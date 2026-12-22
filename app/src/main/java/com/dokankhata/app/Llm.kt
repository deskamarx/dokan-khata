package com.dokankhata.app
import android.app.ActivityManager
import android.content.Context
import com.llamatik.library.platform.LlamaBridge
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

    private fun prompt(q: String) = "<|im_start|>system\nRewrite the shop owner's request (Bengali, English or Banglish) as ONE command. Commands:\n" +
        "today sales report | month sales report | low stock | NAME due | NAME paid AMOUNT | add QTY stock PRODUCT | set price PRODUCT AMOUNT | sell QTY PRODUCT | complete sale | open products\n" +
        "Keep names and numbers. If none fits, answer unknown.<|im_end|>\n" +
        "<|im_start|>user\najke koto bikri holo<|im_end|>\n<|im_start|>assistant\ntoday sales report<|im_end|>\n" +
        "<|im_start|>user\n$q<|im_end|>\n<|im_start|>assistant\n"
}
