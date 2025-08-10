import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  PermissionsAndroid,
  Platform,
} from 'react-native';

import { NativeModules } from 'react-native';

interface USSDResponse {
  success: boolean;
  response: string;
  request: string;
  timestamp: number;
}

interface PermissionStatus {
  hasCallPermission: boolean;
  isAPISupported: boolean;
  apiLevel: number;
}

interface CarrierInfo {
  carrierName: string;
  countryIso: string;
  networkOperator: string;
  simOperatorName?: string;
}

const { USSDTurbo } = NativeModules;

const App: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<string>('');
  const [carrierInfo, setCarrierInfo] = useState<CarrierInfo | null>(null);
  const [permissions, setPermissions] = useState<PermissionStatus | null>(null);
  const [supportedDevice, setSupportedDevice] = useState<boolean>(false);

  const USSD_CODES = {
    SAFARICOM_BALANCE: '*828#',
    SAFARICOM_DATA: '*544#', 
    SAFARICOM_AIRTIME_TRANSFER: '*141#',
    AIRTEL_BALANCE: '*144#',
    AIRTEL_DATA: '*544#',
    TELKOM_BALANCE: '*544#',
    
    MTN_UG_BALANCE: '*131#',
    AIRTEL_UG_BALANCE: '*144#',
    
    VODACOM_TZ_BALANCE: '*144#',
    TIGO_TZ_BALANCE: '*150#',
  };

  useEffect(() => {
    initializeUSSD();
  }, []);

  const initializeUSSD = async () => {
    const isSupported = await USSDTurbo.isUSSDSupported();
console.log(isSupported,"testing")
    try {
      
      const isSupported = await USSDTurbo.isUSSDSupported();
      setSupportedDevice(isSupported);


      if (isSupported) {
        
        const permStatus = await USSDTurbo.checkPermissions();
        setPermissions(permStatus);

        
        const carrier = await USSDTurbo.getCarrierInfo();
        console.log(carrier)
        setCarrierInfo(carrier);
      }
    } catch (error) {
      console.error('Failed to initialize USSD:', error);
    }
  };

  const requestPhonePermission = async (): Promise<boolean> => {
    if (Platform.OS !== 'android') {
      return false;
    }

    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.CALL_PHONE,
        {
          title: 'Phone Call Permission',
          message: 'This app needs access to phone calls to send USSD codes for checking balance and other services.',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'Grant Permission',
        }
      );

      if (granted === PermissionsAndroid.RESULTS.GRANTED) {
        const permStatus = await USSDTurbo.checkPermissions();
        setPermissions(permStatus);
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Permission request failed:', error);
      return false;
    }
  };

  const executeUSSD = async (code: string, description: string) => {
    if (!supportedDevice) {
      Alert.alert('Not Supported', 'USSD is not supported on this device (requires Android 8.0+)');
      return;
    }

    setLoading(true);
    setResponse('');

    try {
      if (!permissions?.hasCallPermission) {
        const granted = await requestPhonePermission();
        if (!granted) {
          Alert.alert(
            'Permission Required', 
            'Phone permission is required to send USSD codes. Please grant permission in settings.',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Settings', onPress: () => {/* Open app settings */} }
            ]
          );
          return;
        }
      }

      const result: USSDResponse = await USSDTurbo.sendUSSDRequest(code);
      
      setResponse(result.response);
      
      console.log(
        `${description} Result`,
        result.response,
      
      );

    } catch (error: any) {
      console.log('USSD Error:', error);
      
      let errorMessage = 'Unknown error occurred';
      
      if (error.code === 'USSD_ERROR') {
        errorMessage = error.message || 'USSD operation failed';
      } else if (error.message) {
        errorMessage = error.message;
      }

      console.log('USSD Error', errorMessage);
      setResponse(`Error: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  const getCarrierSpecificCodes = () => {
    if (!carrierInfo) return [];

    const carrier = carrierInfo.carrierName.toLowerCase();
    const country = carrierInfo.countryIso.toLowerCase();

    if (country === 'ke') { 
      if (carrier.includes('safaricom')) {
        return [
          { code: USSD_CODES.SAFARICOM_BALANCE, name: 'Check Balance', icon: '💰' },
          { code: USSD_CODES.SAFARICOM_DATA, name: 'Data Bundles', icon: '📱' },
          { code: USSD_CODES.SAFARICOM_AIRTIME_TRANSFER, name: 'Send Money', icon: '💸' },
        ];
      } else if (carrier.includes('airtel')) {
        return [
          { code: USSD_CODES.AIRTEL_BALANCE, name: 'Check Balance', icon: '💰' },
          { code: USSD_CODES.AIRTEL_DATA, name: 'Data Bundles', icon: '📱' },
        ];
      }
    } else if (country === 'ug') { // Uganda
      if (carrier.includes('mtn')) {
        return [
          { code: USSD_CODES.MTN_UG_BALANCE, name: 'Check Balance', icon: '💰' },
        ];
      }
    }

    return [
      { code: '*144#', name: 'Check Balance', icon: '💰' },
      { code: '*544#', name: 'Data Bundles', icon: '📱' },
    ];
  };

  const renderCarrierInfo = () => {
    if (!carrierInfo) return null;

    return (
      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>📡 Carrier Information</Text>
        <Text style={styles.infoText}>Carrier: {carrierInfo.carrierName || 'Unknown'}</Text>
        <Text style={styles.infoText}>Country: {carrierInfo.countryIso?.toUpperCase() || 'Unknown'}</Text>
        <Text style={styles.infoText}>Network: {carrierInfo.networkOperator || 'Unknown'}</Text>
        {carrierInfo.simOperatorName && (
          <Text style={styles.infoText}>SIM: {carrierInfo.simOperatorName}</Text>
        )}
      </View>
    );
  };

  const renderPermissionStatus = () => {
    if (!permissions) return null;

    return (
      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>🔒 Permission Status</Text>
        <Text style={styles.infoText}>
          Phone Permission: {permissions.hasCallPermission ? '✅ Granted' : '❌ Required'}
        </Text>
        <Text style={styles.infoText}>
          API Support: {permissions.isAPISupported ? '✅ Supported' : '❌ Not Supported'}
        </Text>
        <Text style={styles.infoText}>Android API Level: {permissions.apiLevel}</Text>
      </View>
    );
  };

  if (!supportedDevice) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContent}>
          <Text style={styles.errorTitle}>📵 USSD Not Supported</Text>
          <Text style={styles.errorText}>
            Your device doesn't support USSD operations. 
            Requires Android 8.0+ (API level 26).
          </Text>
          <Text style={styles.errorText}>
            Current API Level: {permissions?.apiLevel }
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentInsetAdjustmentBehavior="automatic">
        <View style={styles.header}>
          <Text style={styles.title}>📞 USSD Turbo Module</Text>
          <Text style={styles.subtitle}>Test USSD functionality</Text>
        </View>

        {renderCarrierInfo()}
        {renderPermissionStatus()}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>💳 Quick Actions</Text>
          
          {getCarrierSpecificCodes().map((item, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.ussdButton,
                loading && styles.disabledButton
              ]}
              onPress={() => executeUSSD(item.code, item.name)}
              disabled={loading}
            >
              <Text style={styles.buttonIcon}>{item.icon}</Text>
              <View style={styles.buttonContent}>
                <Text style={styles.buttonTitle}>{item.name}</Text>
                <Text style={styles.buttonCode}>{item.code}</Text>
              </View>
              {loading && <ActivityIndicator size="small" color="#666" />}
            </TouchableOpacity>
          ))}

          {!permissions?.hasCallPermission && (
            <TouchableOpacity
              style={styles.permissionButton}
              onPress={requestPhonePermission}
            >
              <Text style={styles.permissionButtonText}>
                🔓 Grant Phone Permission
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {response ? (
          <View style={styles.responseCard}>
            <Text style={styles.responseTitle}>📋 Last Response</Text>
            <ScrollView style={styles.responseScroll}>
              <Text style={styles.responseText}>{response}</Text>
            </ScrollView>
          </View>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⚙️ Custom USSD</Text>
          <Text style={styles.infoText}>
            Tap any button above to test USSD functionality with common codes.
            The response will appear in the response section.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};
export default App;
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  header: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginTop: 4,
  },
  section: {
    margin: 15,
    padding: 15,
    backgroundColor: '#fff',
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  infoCard: {
    margin: 15,
    padding: 15,
    backgroundColor: '#fff',
    borderRadius: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  ussdButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    marginBottom: 10,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  disabledButton: {
    opacity: 0.6,
  },
  buttonIcon: {
    fontSize: 24,
    marginRight: 15,
  },
  buttonContent: {
    flex: 1,
  },
  buttonTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  buttonCode: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  permissionButton: {
    padding: 15,
    backgroundColor: '#FF6B6B',
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  permissionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  responseCard: {
    margin: 15,
    padding: 15,
    backgroundColor: '#fff',
    borderRadius: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#28a745',
    maxHeight: 200,
  },
  responseTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  responseScroll: {
    maxHeight: 120,
  },
  responseText: {
    fontSize: 14,
    color: '#333',
    fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace',
    lineHeight: 20,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FF6B6B',
    textAlign: 'center',
    marginBottom: 15,
  },
  errorText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 10,
    lineHeight: 22,
  },
});