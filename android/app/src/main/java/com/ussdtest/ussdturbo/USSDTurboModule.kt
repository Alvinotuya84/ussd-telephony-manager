package com.ussdturbo

import com.facebook.react.bridge.*
import com.facebook.react.module.annotations.ReactModule
import com.facebook.react.turbomodule.core.interfaces.TurboModule
import kotlinx.coroutines.*
import android.os.Build
import com.ussdtest.ussdturbo.USSDHelper

@ReactModule(name = USSDModule.NAME)
class USSDModule(reactContext: ReactApplicationContext) : 
    ReactContextBaseJavaModule(reactContext), TurboModule {
    
    companion object {
        const val NAME = "USSDTurbo"
        const val API_LEVEL_REQUIRED = Build.VERSION_CODES.O
        const val USSD_TIMEOUT = 30000L
    }
    
    private val ussdHelper = USSDHelper(reactContext)
    private val coroutineScope = CoroutineScope(Dispatchers.Main + SupervisorJob())
    
    override fun getName(): String = NAME
    
    @ReactMethod
    fun sendUSSDRequest(ussdCode: String, promise: Promise) {
        coroutineScope.launch {
            try {
                val result = ussdHelper.executeUSSD(ussdCode)
                
                when (result) {
                    is USSDHelper.USSDResult.Success -> {
                        val response = Arguments.createMap().apply {
                            putBoolean("success", true)
                            putString("response", result.response)
                            putString("request", result.request)
                            putDouble("timestamp", result.timestamp.toDouble())
                        }
                        promise.resolve(response)
                    }
                    is USSDHelper.USSDResult.Error -> {
                        val errorData = Arguments.createMap().apply {
                            putString("message", result.message)
                            putInt("code", result.code)
                            putString("request", result.request)
                        }
                        promise.reject("USSD_ERROR", result.message, errorData as WritableMap)
                    }
                }
            } catch (e: Exception) {
                promise.reject("USSD_EXCEPTION", e.message ?: "Unknown error", e)
            }
        }
    }
    
    @ReactMethod
    fun checkPermissions(promise: Promise) {
        try {
            val result = Arguments.createMap().apply {
                putBoolean("hasCallPermission", ussdHelper.hasCallPermission())
                putBoolean("isAPISupported", ussdHelper.isAPISupported())
                putInt("apiLevel", Build.VERSION.SDK_INT)
            }
            promise.resolve(result)
        } catch (e: Exception) {
            promise.reject("PERMISSION_CHECK_ERROR", e.message ?: "Permission check failed", e)
        }
    }
    
    @ReactMethod
    fun getCarrierInfo(promise: Promise) {
        try {
            val carrierInfo = ussdHelper.getCarrierInfo()
            val result = Arguments.createMap().apply {
                putString("carrierName", carrierInfo.carrierName)
                putString("countryIso", carrierInfo.countryIso)
                putString("networkOperator", carrierInfo.networkOperator)
                carrierInfo.simOperatorName?.let { 
                    putString("simOperatorName", it) 
                }
            }
            promise.resolve(result)
        } catch (e: Exception) {
            promise.reject("CARRIER_INFO_ERROR", e.message ?: "Failed to get carrier info", e)
        }
    }
    
    @ReactMethod(isBlockingSynchronousMethod = true)
    fun isUSSDSupported(): Boolean {
        return ussdHelper.isAPISupported()
    }
    
    @ReactMethod(isBlockingSynchronousMethod = true)
    fun hasCallPermission(): Boolean {
        return ussdHelper.hasCallPermission()
    }
    
    override fun getConstants(): Map<String, Any> {
        return mapOf(
            "API_LEVEL_REQUIRED" to API_LEVEL_REQUIRED,
            "PERMISSION_ERROR_CODE" to USSDHelper.PERMISSION_ERROR_CODE,
            "API_ERROR_CODE" to USSDHelper.API_ERROR_CODE,
            "USSD_TIMEOUT" to USSD_TIMEOUT
        )
    }
    
    override fun invalidate() {
        coroutineScope.cancel()
        super.invalidate()
    }
}