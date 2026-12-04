package com.nirvorpay.sync

import android.app.Notification
import android.content.Context
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.concurrent.ConcurrentHashMap

class NotificationSyncService : NotificationListenerService() {

    private val scope = CoroutineScope(Dispatchers.IO + SupervisorJob())
    private val recentTrxCache = ConcurrentHashMap<String, Long>()

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        if (sbn == null) return
        val pkg = sbn.packageName ?: return
        if (pkg == packageName) return

        val extras = sbn.notification?.extras ?: return
        val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString()?.trim().orEmpty()
        val text = extras.getCharSequence(Notification.EXTRA_TEXT)?.toString()?.trim().orEmpty()
        val bigText = extras.getCharSequence(Notification.EXTRA_BIG_TEXT)?.toString()?.trim().orEmpty()

        val body = if (bigText.length > text.length) bigText else text
        if (body.isBlank()) return

        val parsed = SmsParser.parse(title, body)
        if (!parsed.isValid) return

        // Deduplicate within 5 minutes in case notification updates or summaries re-fire
        val now = System.currentTimeMillis()
        val lastSeen = recentTrxCache[parsed.trxId]
        if (lastSeen != null && (now - lastSeen) < 300_000L) {
            return
        }
        recentTrxCache[parsed.trxId] = now

        // Prune cache occasionally
        if (recentTrxCache.size > 100) {
            recentTrxCache.entries.removeIf { (now - it.value) > 600_000L }
        }

        val senderName = title.ifBlank { parsed.provider.uppercase() }

        scope.launch {
            pushPaymentNotification(applicationContext, senderName, body, parsed.trxId, parsed.amount, parsed.provider)
        }
    }

    private fun pushPaymentNotification(
        context: Context,
        sender: String,
        rawMessage: String,
        trxId: String,
        amount: Double,
        provider: String
    ) {
        try {
            val prefs = context.getSharedPreferences("nirvor_prefs", Context.MODE_PRIVATE)
            val serverUrl = prefs.getString("server_url", "https://nirvorpay.xyz")?.trimEnd('/') ?: return
            val token = prefs.getString("device_token", null) ?: return
            if (!serverUrl.startsWith("https://")) return

            val url = URL("$serverUrl/api/v1/device/sms-sync")
            val conn = url.openConnection() as HttpURLConnection
            conn.requestMethod = "POST"
            conn.setRequestProperty("Content-Type", "application/json")
            conn.setRequestProperty("Authorization", "Bearer $token")
            conn.connectTimeout = 8000
            conn.readTimeout = 8000
            conn.doOutput = true

            val payload = JSONObject().apply {
                put("sender", sender)
                put("raw_message", rawMessage)
            }

            conn.outputStream.use { os ->
                os.write(payload.toString().toByteArray(Charsets.UTF_8))
            }

            val code = conn.responseCode
            conn.disconnect()

            if (code in 200..299) {
                val timeStr = SimpleDateFormat("hh:mm a", Locale.getDefault()).format(Date())
                prefs.edit()
                    .putString("last_sync_info", "${provider.uppercase()} ৳${amount.toInt()} • TrxID: $trxId ($timeStr)")
                    .apply()
            }
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }
}
