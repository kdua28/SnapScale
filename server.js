const express = require('express');
const multer = require('multer');
const { PutObjectCommand } = require("@aws-sdk/client-s3");
const s3Client = require('./s3-config');
const { processFileInBackground } = require('./processor-logic'); 
require('dotenv').config();
const cors = require('cors');

const app = express();
app.use(cors());                 // 2. This allows your HTML file to talk to your Server
app.use(express.static('.'));
const upload = multer({ storage: multer.memoryStorage() });

app.post('/upload', upload.single('file'), async (req, res) => {
  try {
    const s3Key = `uploads/${Date.now()}-${req.file.originalname}`;
    await s3Client.send(new PutObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME,
      Key: s3Key,
      Body: req.file.buffer,
    }));

    processFileInBackground(s3Key, req.body.type);
    res.status(202).send("File uploaded and processing started!");
  } catch (err) {
    res.status(500).send(err.message);
  }
});

app.listen(3000, () => console.log("🚀 Server ready at http://localhost:3000"));