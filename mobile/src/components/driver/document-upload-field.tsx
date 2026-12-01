import { useState } from 'react';
import { Alert, Platform, View } from 'react-native';

import { UploadCard } from '@/components/driver/upload-card';
import { Text } from '@/components/ui/text';
import type { DocumentUpload } from '@/constants/driver-application';
import type { PhotoSource } from '@/services/avatar-photo-picker';
import { pickDocumentPhoto } from '@/services/document-photo-picker';
import { pickModelFile } from '@/services/model-file-picker';
import type { DriverDocumentFile } from '@/types/driver';

type DocumentUploadFieldProps = {
  upload: DocumentUpload;
  file?: DriverDocumentFile;
  onChange: (file: DriverDocumentFile | undefined) => void;
  error?: string;
  hint?: string;
};

export function DocumentUploadField({ upload, file, onChange, error, hint }: DocumentUploadFieldProps) {
  const [pickError, setPickError] = useState<string>();
  const message = pickError ?? error;

  const pick = async (source: PhotoSource) => {
    const result = await pickDocumentPhoto(source, upload.type);
    if (!result) return;
    if (!result.ok) return setPickError(result.error);
    setPickError(undefined);
    onChange(result.file);
  };

  const pickModel = async () => {
    const result = await pickModelFile();
    if (!result.ok) return result.error ? setPickError(result.error) : undefined;
    setPickError(undefined);
    onChange({
      uri: result.file.uri,
      fileName: result.file.fileName,
      fileSize: result.file.sizeBytes,
      mimeType: 'application/octet-stream',
      webFile: result.file.webFile,
    });
  };

  const choose = () => {
    if (upload.type === 'vehicle_model') {
      if (!file) return void pickModel();
      return Alert.alert(upload.title, file.fileName, [
        { text: 'Choose Another File', onPress: () => void pickModel() },
        { text: 'Remove', style: 'destructive', onPress: () => onChange(undefined) },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
    if (Platform.OS === 'web') return void pick('library');
    Alert.alert(upload.title, file ? file.fileName : undefined, [
      { text: 'Take Photo', onPress: () => void pick('camera') },
      { text: 'Choose from Library', onPress: () => void pick('library') },
      ...(file ? [{ text: 'Remove', style: 'destructive' as const, onPress: () => onChange(undefined) }] : []),
      { text: 'Cancel', style: 'cancel' as const },
    ]);
  };

  return (
    <View className="gap-1.5">
      <UploadCard
        icon={upload.icon}
        title={upload.title}
        hint={hint ?? upload.hint}
        fileName={file?.fileName}
        error={!!message}
        onPress={choose}
      />
      {!!message && <Text className="px-1 text-xs text-destructive-strong">{message}</Text>}
    </View>
  );
}
