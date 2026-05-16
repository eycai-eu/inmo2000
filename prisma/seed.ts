import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // Create admin user
  const hashedPassword = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@inmo2000.com' },
    update: {},
    create: {
      name: 'Admin',
      email: 'admin@inmo2000.com',
      password: hashedPassword,
      role: 'ADMIN'
    }
  });

  // Create sample properties (owned by admin)
  const properties = await Promise.all([
    prisma.property.create({
      data: {
        title: 'Casa Moderna en Polanco',
        description: 'Hermosa casa con acabados de lujo en zona premium',
        price: 12500000,
        address: 'Calle Montepanes 145, Polanco',
        city: 'Ciudad de México',
        bedrooms: 4,
        bathrooms: 3,
        area: 320,
        status: 'AVAILABLE',
        photos: ['https://picsum.photos/seed/prop1/800/600', 'https://picsum.photos/seed/prop2/800/600'],
        userId: admin.id
      }
    }),
    prisma.property.create({
      data: {
        title: 'Departamento en Condesa',
        description: 'Moderno departamento con vista panorámica',
        price: 6800000,
        address: 'Avenida Tamaulipas 35, Condesa',
        city: 'Ciudad de México',
        bedrooms: 2,
        bathrooms: 2,
        area: 110,
        status: 'AVAILABLE',
        photos: ['https://picsum.photos/seed/prop3/800/600'],
        userId: admin.id
      }
    })
  ]);

  // Create a sample lead from Meta (assigned to admin)
  await prisma.lead.create({
    data: {
      name: 'María López',
      email: 'maria.lopez@email.com',
      phone: '+52 55 1234 5678',
      source: 'META',
      status: 'NEW',
      property: { connect: { id: properties[0].id } },
      userId: admin.id
    }
  });

  console.log(`Seeded: admin user and ${properties.length} sample properties`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => await prisma.$disconnect());
