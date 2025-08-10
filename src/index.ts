import NativeUSSDTurbo from './NativeUSSDTurbo';
import type { USSDResponse, PermissionStatus, CarrierInfo } from './NativeUSSDTurbo';

export type { USSDResponse, PermissionStatus, CarrierInfo };

export default NativeUSSDTurbo;

export const sendUSSD = async (code: string): Promise<USSDResponse> => {
  return await NativeUSSDTurbo.sendUSSDRequest(code);
};

export const checkUSSDPermissions = async (): Promise<PermissionStatus> => {
  return await NativeUSSDTurbo.checkPermissions();
};

export const isUSSDSupported = (): boolean => {
  return NativeUSSDTurbo.isUSSDSupported();
};

export const getCarrierInfo = async (): Promise<CarrierInfo> => {
  return await NativeUSSDTurbo.getCarrierInfo();
};