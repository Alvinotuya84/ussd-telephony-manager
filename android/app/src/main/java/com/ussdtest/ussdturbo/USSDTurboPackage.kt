package com.ussdtest.ussdturbo

import com.facebook.react.TurboReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfoProvider
import com.facebook.react.module.model.ReactModuleInfo
import com.ussdturbo.USSDModule

class USSDTurboPackage : TurboReactPackage() {

    override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? {
        return if (name == USSDModule.NAME) {
            USSDModule(reactContext)
        } else {
            null
        }
    }

    override fun getReactModuleInfoProvider(): ReactModuleInfoProvider {
        return ReactModuleInfoProvider {
            mapOf(
                USSDModule.NAME to ReactModuleInfo(
                    USSDModule.NAME,
                    USSDModule.NAME,
                    false, 
                    false, 
                    true,  
                    false, 
                    true   
                )
            )
        }
    }
}