import MongoStore from "connect-mongo";
import session from "express-session";

export function createSessionMiddleware({
  sessionSecret,
  mongoUri,
  isProduction,
  store,
}) {
  const sessionStore =
    store ||
    (mongoUri
      ? MongoStore.create({
          mongoUrl: mongoUri,
          collectionName: "sessions",
          ttl: 8 * 60 * 60,
        })
      : new session.MemoryStore());

  return session({
    name: "first_ring_session",
    secret: sessionSecret,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: isProduction,
      sameSite: "strict",
      maxAge: 8 * 60 * 60 * 1000,
    },
  });
}
