const express = require('express');
const multer = require('multer');
const { PutObjectCommand } = require("@aws-sdk/client-s3");
const s3Client = require('./s3-config');
const { processFileInBackground } = require('./processor-logic');
const cors = require('cors');
require('dotenv').config();

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

app.use(cors());
app.use(express.static('.'));
app.use(express.json());

app.post('/upload', upload.single('file'), async (req, res) => {
  try {
    const s3Key = `uploads/${Date.now()}-${req.file.originalname}`;
    await s3Client.send(new PutObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME,
      Key: s3Key,
      Body: req.file.buffer,
    }));

    const resultUrl = await processFileInBackground(s3Key);
    res.status(200).json({ url: resultUrl });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(process.env.PORT || 3000, () => console.log("🚀 Server ready!"));
