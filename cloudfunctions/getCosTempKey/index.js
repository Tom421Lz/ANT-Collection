const STS = require('qcloud-cos-sts')

// IMPORTANT:
// Do not hardcode SecretId/SecretKey in repo. Configure them as environment
// variables in your cloud function runtime.
//
// Recommended env names:
// - COS_SECRET_ID / COS_SECRET_KEY
// (compatible aliases: TENCENT_SECRET_ID / TENCENT_SECRET_KEY)

exports.main = async () => {
  const secretId = process.env.COS_SECRET_ID || process.env.TENCENT_SECRET_ID
  const secretKey = process.env.COS_SECRET_KEY || process.env.TENCENT_SECRET_KEY

  if (!secretId || !secretKey) {
    throw new Error('Missing COS credentials: set COS_SECRET_ID/COS_SECRET_KEY in env')
  }

  const config = {
    bucket: 'ant-data-1431750322',
    region: 'ap-guangzhou',
    allowPrefix: 'ant-images/*',
  }

  return new Promise((resolve, reject) => {
    STS.getCredential(
      {
        secretId,
        secretKey,
        durationSeconds: 1800,
        policy: {
          version: '2.0',
          statement: [
            {
              action: ['name/cos:PostObject', 'name/cos:PutObject'],
              effect: 'allow',
              resource: [`qcs::cos:${config.region}:uid/1431750322:${config.bucket}/${config.allowPrefix}`],
            },
          ],
        },
      },
      (err, tempKeys) => {
        if (err) return reject(err)
        resolve(tempKeys)
      },
    )
  })
}

