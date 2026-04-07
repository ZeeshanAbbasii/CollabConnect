const jwt = require('jsonwebtoken');

const ACCESS_TOKEN_EXPIRES_IN = '7d';
const REFRESH_TOKEN_EXPIRES_IN = '30d';

function signAccessToken(payload, secret) {
  return jwt.sign(payload, secret, { expiresIn: ACCESS_TOKEN_EXPIRES_IN });
}

function signRefreshToken(payload, secret) {
  return jwt.sign(payload, secret, { expiresIn: REFRESH_TOKEN_EXPIRES_IN });
}

function buildAuthTokens(user, secret) {
  const basePayload = {
    id: user._id.toString(),
    role: user.role,
  };

  return {
    accessToken: signAccessToken(basePayload, secret),
    refreshToken: signRefreshToken(basePayload, secret),
    expiresIn: ACCESS_TOKEN_EXPIRES_IN,
  };
}

module.exports = {
  ACCESS_TOKEN_EXPIRES_IN,
  REFRESH_TOKEN_EXPIRES_IN,
  buildAuthTokens,
};
