const { PrismaClient } = require('@prisma/client');

// One shared PrismaClient for the whole app (never create one per request)
const prisma = new PrismaClient({
  log: ['query'],
});

module.exports = { prisma };
