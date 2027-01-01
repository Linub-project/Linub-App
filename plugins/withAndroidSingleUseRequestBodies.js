const { withMainApplication } = require('expo/config-plugins');

const installFactory = `    // Linub's API client owns retries for requests with a body.
    com.facebook.react.modules.network.OkHttpClientProvider.setOkHttpClientFactory {
      com.facebook.react.modules.network.OkHttpClientProvider.createClientBuilder(this)
        .addInterceptor { chain ->
          val request = chain.request()
          val body = request.body
          if (body == null || !request.url.encodedPath.startsWith("/api/v1/") || body.isOneShot()) {
            chain.proceed(request)
          } else {
            val singleUse = object : okhttp3.RequestBody() {
              override fun contentType() = body.contentType()
              override fun contentLength() = body.contentLength()
              override fun writeTo(sink: okio.BufferedSink) = body.writeTo(sink)
              override fun isOneShot() = true
              override fun isDuplex() = body.isDuplex()
            }
            chain.proceed(request.newBuilder().method(request.method, singleUse).build())
          }
        }
        .build()
    }
`;

module.exports = function withAndroidSingleUseRequestBodies(config) {
  return withMainApplication(config, result => {
    const main = result.modResults;
    const parentOnCreate = '    super.onCreate()\n';
    const kotlin = main.contents.replace(/\r\n/g, '\n');
    if (main.language !== 'kt' || !kotlin.includes(parentOnCreate)) {
      throw new Error('Cannot install the Linub Android request retry policy in MainApplication.');
    }
    if (!kotlin.includes('Linub\'s API client owns retries')) {
      main.contents = kotlin.replace(parentOnCreate, parentOnCreate + installFactory);
    }
    return result;
  });
};
