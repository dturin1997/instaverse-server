# Instaverse API

Express, Mongoose and MongoDB. Use Node 22 or 24 and MongoDB 6 or later.

```sh
npm ci
cp .env.example .env
openssl rand -hex 32
```

Set JWT_SECRET in .env to the generated value. Set MONGO_URI to your database and CLIENT_ORIGIN to the exact browser origin. Omitting CLIENT_ORIGIN permits all origins. Start MongoDB and run `npm start`. Run `npm test` for HTTP tests with mocked persistence. Tests use a temporary loopback port.

## Release checklist

- Rotate previously committed database credentials and provision a fresh JWT_SECRET in the deployment secret store. Existing sessions must sign in again.
- Back up the database. Review user emails for duplicates under English case-insensitive collation. Resolve conflicts before startup. The service waits for a unique email index, which requires index creation permissions.
- Deploy both projects together. Verify registration, login, image upload and cross-account permissions on staging. Allow 8 MB JSON requests at the reverse proxy. Use HTTPS and rate-limit authentication requests.

## Routes

| Method | Path | Access |
| --- | --- | --- |
| POST | /user/signup, /user/login | Public |
| GET | /stories | Public |
| POST | /stories | Signed in |
| PATCH, DELETE | /stories/:id | Owner |
| PATCH | /stories/:id/likeStory | Signed in |

Send the session token as a Bearer token. Story input accepts caption, tags and a base64 image data URL. The client limits uploads to 5 MB. Successful deletion returns HTTP 204. Error responses contain a message field.

## Feed and image storage

Request `GET /stories?limit=12` for a page of items in descending ObjectId order. Pass nextCursor as the before parameter for subsequent pages until null. Limits range from 1 through 20. Requests without parameters retain the legacy array format for the first 12 stories.

Set S3_BUCKET, AWS_REGION and IMAGE_BASE_URL to enable S3 for new uploads. The base URL must be an HTTPS origin or CDN path serving the bucket root. Use an IAM role with PutObject and DeleteObject restricted to the stories/ prefix. Give the CDN read access. Serve images from a separate origin with content sniffing disabled. Existing inline images remain usable. With storage settings omitted the API keeps inline storage. Replaced and deleted objects are removed on a best-effort basis. Monitor cleanup warnings.
