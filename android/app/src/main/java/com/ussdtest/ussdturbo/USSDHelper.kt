package com.ussdtest.ussdturbo

import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.telephony.TelephonyManager
import androidx.core.app.ActivityCompat
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlin.coroutines.resume

class USSDHelper(private val context: Context) {

    private val telephonyManager: TelephonyManager =
        context.getSystemService(Context.TELEPHONY_SERVICE) as TelephonyManager

    companion object {
        const val PERMISSION_ERROR_CODE = -1
        const val API_ERROR_CODE = -2
        const val SERVICE_UNAVAILABLE_CODE = -3
    }

    suspend fun executeUSSD(ussdCode: String): USSDResult = suspendCancellableCoroutine { continuation ->
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            if (hasCallPermission()) {

                val callback = object : TelephonyManager.UssdResponseCallback() {
                    override fun onReceiveUssdResponse(
                        telephonyManager: TelephonyManager,
                        request: String,
                        response: CharSequence
                    ) {
                        if (continuation.isActive) {
                            continuation.resume(
                                USSDResult.Success(
                                    response = response.toString(),
                                    request = request,
                                    timestamp = System.currentTimeMillis()
                                )
                            )
                        }
                    }

                    override fun onReceiveUssdResponseFailed(
                        telephonyManager: TelephonyManager,
                        request: String,
                        failureCode: Int
                    ) {
                        if (continuation.isActive) {
                            val errorMessage = when (failureCode) {
                                TelephonyManager.USSD_RETURN_FAILURE -> "USSD operation failed"
                                TelephonyManager.USSD_ERROR_SERVICE_UNAVAIL -> "USSD service unavailable"
                                else -> "Unknown USSD error: $failureCode"
                            }
                            continuation.resume(
                                USSDResult.Error(errorMessage, failureCode, request)
                            )
                        }
                    }
                }

                try {
                    telephonyManager.sendUssdRequest(
                        ussdCode,
                        callback,
                        Handler(Looper.getMainLooper())
                    )

                    continuation.invokeOnCancellation {
                      
                    }

                } catch (e: Exception) {
                    if (continuation.isActive) {
                        continuation.resume(
                            USSDResult.Error("Failed to send USSD: ${e.message}", -999, ussdCode)
                        )
                    }
                }

            } else {
                continuation.resume(
                    USSDResult.Error("CALL_PHONE permission required", PERMISSION_ERROR_CODE, ussdCode)
                )
            }
        } else {
            continuation.resume(
                USSDResult.Error("Android API 26+ required for USSD", API_ERROR_CODE, ussdCode)
            )
        }
    }

    fun hasCallPermission(): Boolean {
        return ActivityCompat.checkSelfPermission(
            context,
            android.Manifest.permission.CALL_PHONE
        ) == PackageManager.PERMISSION_GRANTED
    }

    fun isAPISupported(): Boolean = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O

    fun getCarrierInfo(): CarrierInfo {
        return CarrierInfo(
            carrierName = telephonyManager.networkOperatorName ?: "",
            countryIso = telephonyManager.networkCountryIso ?: "",
            networkOperator = telephonyManager.networkOperator ?: "",
            simOperatorName = telephonyManager.simOperatorName
        )
    }

    sealed class USSDResult {
        data class Success(
            val response: String,
            val request: String,
            val timestamp: Long
        ) : USSDResult()

        data class Error(
            val message: String,
            val code: Int,
            val request: String
        ) : USSDResult()
    }

    data class CarrierInfo(
        val carrierName: String,
        val countryIso: String,
        val networkOperator: String,
        val simOperatorName: String?
    )
}