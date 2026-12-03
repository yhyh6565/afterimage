import type { Echo } from '../types/scan'

type Metadata = Record<string, unknown>

function hasValue(metadata: Metadata, keys: string[]): boolean {
  return keys.some((key) => metadata[key] !== undefined && metadata[key] !== null && metadata[key] !== '')
}

export function metadataToEchoes(metadata: Metadata): Echo[] {
  const echoes: Echo[] = []

  if (hasValue(metadata, ['latitude', 'longitude', 'GPSLatitude', 'GPSLongitude'])) {
    echoes.push({
      id: 'metadata-location',
      kind: 'location',
      label: 'Saved location',
      detail: 'The file contains a place where this picture was made.',
      risk: 'high',
      status: 'found',
      source: 'metadata',
    })
  }

  if (hasValue(metadata, ['Make', 'Model', 'LensModel', 'Software'])) {
    echoes.push({
      id: 'metadata-device',
      kind: 'metadata',
      label: 'Device details',
      detail: 'The file names the device or software that made it.',
      risk: 'medium',
      status: 'found',
      source: 'metadata',
    })
  }

  if (hasValue(metadata, ['DateTimeOriginal', 'CreateDate', 'ModifyDate'])) {
    echoes.push({
      id: 'metadata-time',
      kind: 'metadata',
      label: 'Saved time',
      detail: 'The file contains when this picture was made.',
      risk: 'low',
      status: 'found',
      source: 'metadata',
    })
  }

  return echoes
}
