import fs from 'fs';
import path from 'path';
import { BlobServiceClient } from '@azure/storage-blob';
import { v4 as uuidv4 } from 'uuid';

const CONN_STR = process.env.AZURE_STORAGE_CONNECTION_STRING || '';
const CONTAINER_NAME = process.env.AZURE_STORAGE_CONTAINER || 'talkdate-uploads';

let containerClient = null;
let containerReady = false;

async function getBlobContainer() {
  if (!CONN_STR) return null;
  if (!containerClient) {
    const service = BlobServiceClient.fromConnectionString(CONN_STR);
    containerClient = service.getContainerClient(CONTAINER_NAME);
  }
  if (!containerReady) {
    await containerClient.createIfNotExists({ access: 'blob' });
    containerReady = true;
  }
  return containerClient;
}

export function isAzureBlobEnabled() {
  return Boolean(CONN_STR);
}

/**
 * Persists an uploaded Multer file to Azure Blob Storage if configured,
 * otherwise keeps it in local uploadsDir and returns the public URL.
 */
export async function persistUploadedFile(file, uploadsDir) {
  const ext = path.extname(file.originalname || '') || '.jpg';
  const blobName = `${Date.now()}-${uuidv4().slice(0, 8)}${ext}`;

  if (CONN_STR) {
    try {
      const container = await getBlobContainer();
      const blockBlob = container.getBlockBlobClient(blobName);
      const buffer = file.buffer || fs.readFileSync(file.path);
      await blockBlob.uploadData(buffer, {
        blobHTTPHeaders: { blobContentType: file.mimetype || 'image/jpeg' }
      });
      // Clean up temporary local file if multer wrote it to disk
      if (file.path && fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
      return blockBlob.url;
    } catch (err) {
      console.error('Azure Blob upload failed, falling back to local disk:', err.message);
    }
  }

  // Local disk fallback
  if (file.filename) {
    return `/uploads/${file.filename}`;
  }
  const dest = path.join(uploadsDir, blobName);
  fs.writeFileSync(dest, file.buffer);
  return `/uploads/${blobName}`;
}
