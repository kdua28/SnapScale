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