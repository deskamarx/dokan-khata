package com.dokankhata.app
import android.app.ActivityManager
import android.content.Context
import android.media.AudioFormat
import android.media.AudioRecord
import com.llamatik.library.platform.LlamaBridge
import com.llamatik.library.platform.WhisperBridge
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.Executors
import java.util.function.Consumer

object Llm {
    private const val SRC = "https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/qwen2.5-0.5b-instruct-q4_k_m.gguf"
    private val work = Executors.newSingleThreadExecutor()
    private var loaded = false
    @Volatile private var downloading = false
    private fun file(c: Context) = File(c.filesDir, "qwen.gguf")
    @JvmStatic fun ready(c: Context) = file(c).exists()

    @JvmStatic fun download(c: Context, note: Consumer<String>) {
        if (downloading || ready(c)) return
        val mem = ActivityManager.MemoryInfo()
        (c.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager).getMemoryInfo(mem)
        if (mem.totalMem < 2_800_000_000L) return note.accept("This phone needs at least 3 GB RAM for the AI model")
        if (c.filesDir.usableSpace < 800_000_000L) return note.accept("Free at least 800 MB of storage first")
        downloading = true
        Thread {
            val part = File(c.filesDir, "qwen.part")
            try {
                val first = URL(SRC).openConnection() as HttpURLConnection
                first.instanceFollowRedirects = false
                val sha = first.getHeaderField("X-Linked-Etag")?.trim('"') ?: error("no checksum")
                val next = URL(URL(SRC), first.getHeaderField("Location"))
                val conn = next.openConnection() as HttpURLConnection
                val md = MessageDigest.getInstance("SHA-256")
                var got = 0L
                var shown = 0L
                conn.inputStream.use { input -> part.outputStream().use { out ->
                    val buf = ByteArray(1 shl 16)
                    while (true) {
                        val n = input.read(buf); if (n < 0) break
                        out.write(buf, 0, n); md.update(buf, 0, n); got += n
                        if (got - shown > 40_000_000L) { shown = got; note.accept("Downloading ${got / 1_000_000} MB") }
                    }
                } }
                val hex = md.digest().joinToString("") { "%02x".format(it) }
                check(hex.equals(sha, true)) { "checksum mismatch" }
                check(part.renameTo(file(c))) { "could not save" }
                note.accept("AI model ready. It now works offline.")
            } catch (e: Exception) {
                part.delete(); note.accept("Download failed: ${e.message}")
            } finally { downloading = false }
        }.start()
    }

    @JvmStatic fun ask(c: Context, text: String, out: Consumer<String>) {
        work.execute {
            val reply = try {
                if (!loaded) loaded = LlamaBridge.initGenerateModel(file(c).absolutePath)
                if (!loaded) "unknown" else LlamaBridge.generate(prompt(text.take(200).replace("<|", "")))
            } catch (e: Throwable) { "unknown" }
            out.accept(reply.substringBefore("<|"))
        }
    }

    private var voiceLoaded = false
    @Volatile private var recording = false
    @Volatile private var installing = false
    private fun voice(c: Context) = File(c.filesDir, "whisper.bin")
    @JvmStatic fun voiceReady(c: Context) = voice(c).exists()

    /** Unpacks models shipped inside the AI APK. */
    @JvmStatic fun install(c: Context, note: Consumer<String>) {
        val names = c.assets.list("ai") ?: return
        val todo = listOf("qwen.gguf" to file(c), "whisper.bin" to voice(c)).filter { it.first in names && !it.second.exists() }
        if (todo.isEmpty() || installing) return
        if (c.filesDir.usableSpace < 900_000_000L) return note.accept("Free 900 MB of storage, then reopen the app to set up AI")
        installing = true
        Thread {
            try {
                note.accept("Setting up built-in AI, please wait")
                for ((name, out) in todo) {
                    val part = File(out.path + ".part")
                    c.assets.open("ai/$name").use { i -> part.outputStream().use { i.copyTo(it, 1 shl 16) } }
                    check(part.renameTo(out))
                }
                note.accept("Built-in AI is ready")
            } catch (e: Exception) { note.accept("AI setup failed: ${e.message}") } finally { installing = false }
        }.start()
    }

    private fun record(out: File) {
        val rate = 16000
        val size = maxOf(AudioRecord.getMinBufferSize(rate, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT), 3200)
        val rec = AudioRecord(1, rate, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, size)
        val pcm = java.io.ByteArrayOutputStream()
        val buf = ShortArray(1600)
        var spoke = false
        var quiet = 0
        try {
            rec.startRecording()
            while (pcm.size() < rate * 2 * 15 && quiet < 20 && (spoke || pcm.size() < rate * 2 * 6)) {
                val n = rec.read(buf, 0, buf.size)
                if (n <= 0) break
                val loud = (0 until n).sumOf { kotlin.math.abs(buf[it].toInt()) } / n > 700
                if (loud) { spoke = true; quiet = 0 } else if (spoke) quiet++
                val b = ByteBuffer.allocate(n * 2).order(ByteOrder.LITTLE_ENDIAN)
                for (i in 0 until n) b.putShort(buf[i])
                pcm.write(b.array())
            }
        } finally { rec.release() }
        check(spoke) { "Heard nothing" }
        val data = pcm.toByteArray()
        val h = ByteBuffer.allocate(44).order(ByteOrder.LITTLE_ENDIAN)
        h.put("RIFF".toByteArray()).putInt(36 + data.size).put("WAVEfmt ".toByteArray()).putInt(16).putShort(1).putShort(1)
        h.putInt(rate).putInt(rate * 2).putShort(2).putShort(16).put("data".toByteArray()).putInt(data.size)
        out.writeBytes(h.array() + data)
    }

    @JvmStatic fun listen(c: Context, lang: String, status: Consumer<String>, heard: Consumer<String>, fail: Consumer<String>) {
        if (recording) return
        recording = true
        work.execute {
            val wav = File(c.cacheDir, "speech.wav")
            try {
                status.accept("🎙 Listening…")
                record(wav)
                status.accept("Understanding… this can take a while")
                if (!voiceLoaded) voiceLoaded = WhisperBridge.initModel(voice(c).absolutePath)
                check(voiceLoaded) { "voice model did not load" }
                val text = WhisperBridge.transcribeWav(wav.absolutePath, lang.take(2)).trim()
                if (text.isEmpty() || text.startsWith("ERROR")) fail.accept("Could not understand") else heard.accept(text)
            } catch (e: Throwable) { fail.accept("Voice: ${e.message}") } finally { wav.delete(); recording = false }
        }
    }

    private fun prompt(q: String) = "<|im_start|>system\nRewrite the shop owner's request (Bengali, English or Banglish) as ONE command. Commands:\n" +
        "today sales report | month sales report | low stock | NAME due | NAME paid AMOUNT | add QTY stock PRODUCT | set price PRODUCT AMOUNT | sell QTY PRODUCT | complete sale | open products\n" +
        "Keep names and numbers. If none fits, answer unknown.<|im_end|>\n" +
        "<|im_start|>user\najke koto bikri holo<|im_end|>\n<|im_start|>assistant\ntoday sales report<|im_end|>\n" +
        "<|im_start|>user\n$q<|im_end|>\n<|im_start|>assistant\n"
}
