const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  const menus = [
    { name: 'Espresso', category: 'Coffee', price: 25000, stock: 20 },
    { name: 'Caramel Latte', category: 'Coffee', price: 35000, stock: 15 },
    { name: 'Matcha Latte', category: 'Non-Coffee', price: 38000, stock: 12 },
    { name: 'Chocolate Croissant', category: 'Pastry', price: 28000, stock: 10 },
    { name: 'Iced Americano', category: 'Coffee', price: 28000, stock: 18 },
  ];

  for (const menu of menus) {
    await prisma.menu.upsert({
      where: { name: menu.name },
      update: {},
      create: menu,
    });
  }

  const customers = [
    { name: 'Aung Aung Oo', email: 'aung@example.com', phone: '081234567890' },
    { name: 'Budi Santoso', email: 'budi@example.com', phone: '081298765432' },
    { name: 'Siti Rahma', email: 'siti@example.com', phone: null },
  ];

  for (const customer of customers) {
    await prisma.customer.upsert({
      where: { email: customer.email },
      update: {},
      create: customer,
    });
  }

  console.log('Seed completed: menus and customers are ready.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
