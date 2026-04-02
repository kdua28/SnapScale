const { GetObjectCommand, PutObjectCommand } = require("@aws-sdk/client-s3");
const s3Client = require('./s3-config');
const sharp = require('sharp');

async function processFileInBackground(fileKey, action) {
  try {
    console.log(`Working on: ${fileKey}...`);
    const data = await s3Client.send(new GetObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME, Key: fileKey
    }));
    
    const chunks = [];
    for await (const chunk of data.Body) { chunks.push(chunk); }
    const buffer = Buffer.concat(chunks);

    if (action === 'resize') {
      const processedBuffer = await sharp(buffer).resize(200).toBuffer();
      await s3Client.send(new PutObjectCommand({
        Bucket: process.env.S3_BUCKET_NAME,
        Key: `results/resized-${Date.now()}.png`,
        Body: processedBuffer
      }));
    }
    console.log("✅ Done!");
  } catch (err) {
    console.error("❌ Error:", err.message);
  }
}

module.exports = { processFileInBackground };