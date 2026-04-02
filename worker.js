const { Worker } = require('bullmq');
const { GetObjectCommand, PutObjectCommand } = require("@aws-sdk/client-s3");
const s3Client = require('./s3-config');
const sharp = require('sharp');
const axios = require('axios');
require('dotenv').config();

const worker = new Worker('file-processing', async (job) => {
  console.log(`Processing job ${job.id}...`);
  const { fileKey, action, webhookUrl } = job.data;

  // 1. Download from S3
  const response = require('node:stream'); 
  const s3Data = await s3Client.send(new GetObjectCommand({
    Bucket: process.env.S3_BUCKET_NAME,
    Key: fileKey
  }));
  
  const chunks = [];
  for await (const chunk of s3Data.Body) { chunks.push(chunk); }
  const buffer = Buffer.concat(chunks);

  // 2. Process based on action
  let resultBuffer;
  if (action === 'resize') {
    resultBuffer = await sharp(buffer).resize(200, 200).toBuffer();
  } else {
    // Add other logic here later
    resultBuffer = buffer; 
  }

  // 3. Upload Result
  const resultKey = `results/${job.id}.png`;
  await s3Client.send(new PutObjectCommand({
    Bucket: process.env.S3_BUCKET_NAME,
    Key: resultKey,
    Body: resultBuffer
  }));

  // 4. Ping Webhook
  if (webhookUrl) {
    await axios.post(webhookUrl, {
      jobId: job.id,
      status: 'completed',
      url: `https://${process.env.S3_BUCKET_NAME}.s3.amazonaws.com/${resultKey}`
    });
  }

  return { success: true };
}, {
  connection: { host: process.env.REDIS_HOST, port: process.env.REDIS_PORT }
});

console.log('Worker is listening for jobs...');