import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

export interface USSDResponse {
  success: boolean;
  response: string;
  request: string;
  timestamp: number;
}

export interface PermissionStatus {
  hasCallPermission: boolean;
  isAPISupported: boolean;
  apiLevel: number;
}

export interface CarrierInfo {
  carrierName: string;
  countryIso: string;
  networkOperator: string;
  simOperatorName?: string;
}

export interface Spec extends TurboModule {
  sendUSSDRequest(ussdCode: string): Promise<USSDResponse>;
  checkPermissions(): Promise<PermissionStatus>;
  getCarrierInfo(): Promise<CarrierInfo>;
  
  isUSSDSupported(): boolean;
  hasCallPermission(): boolean;
  
  // Constants
  getConstants(): {
    API_LEVEL_REQUIRED: number;
    PERMISSION_ERROR_CODE: number;
    API_ERROR_CODE: number;
    USSD_TIMEOUT: number;
  };
}

export default TurboModuleRegistry.getEnforcing<Spec>('USSDTurbo');