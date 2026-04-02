const { GetObjectCommand, PutObjectCommand } = require("@aws-sdk/client-s3");
const s3Client = require('./s3-config');
const sharp = require('sharp');

async function processFileInBackground(fileKey) {
  const data = await s3Client.send(new GetObjectCommand({
    Bucket: process.env.S3_BUCKET_NAME, Key: fileKey
  }));
  const chunks = [];
  for await (const chunk of data.Body) { chunks.push(chunk); }
  const buffer = Buffer.concat(chunks);

  const processedBuffer = await sharp(buffer).resize(200).toBuffer();
  const resultKey = `results/resized-${Date.now()}.png`;

  await s3Client.send(new PutObjectCommand({
    Bucket: process.env.S3_BUCKET_NAME,
    Key: resultKey,
    Body: processedBuffer,
    ContentType: 'image/png'
  }));

  const projectId = 'cwppnsarriptmszzlikj';
  return `https://${projectId}.supabase.co/storage/v1/object/public/${process.env.S3_BUCKET_NAME}/${resultKey}`;
}

module.exports = { processFileInBackground };