import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('[Seed] Clearing existing tables...');
  await prisma.safetyZone.deleteMany({});
  await prisma.warehouse.deleteMany({});
  await prisma.fuelLog.deleteMany({});
  await prisma.delivery.deleteMany({});
  await prisma.order.deleteMany({});
  await prisma.rider.deleteMany({});
  await prisma.customer.deleteMany({});
  await prisma.user.deleteMany({});

  console.log('[Seed] Hashing demo passwords...');
  const hashedPassword = await bcrypt.hash('password123', 10);

  // 1. Create Users & Profiles
  console.log('[Seed] Generating accounts...');
  
  // Customer Account
  const customerUser = await prisma.user.create({
    data: {
      email: 'customer@intelliroute.com',
      password: hashedPassword,
      name: 'Shashi Kiran',
      role: 'CUSTOMER',
      customer: {
        create: {
          phone: '+91 99887 76655',
          address: 'RMZ Millenia, Halasuru, Bangalore',
          latitude: 12.9750,
          longitude: 77.6250,
        }
      }
    }
  });

  // Rider Account
  const riderUser = await prisma.user.create({
    data: {
      email: 'rider@intelliroute.com',
      password: hashedPassword,
      name: 'Rahul Kumar',
      role: 'RIDER',
      rider: {
        create: {
          phone: '+91 88776 65544',
          status: 'AVAILABLE',
          vehicleType: 'BIKE',
          mileage: 40.0,
          fuel: 6.0,
          currentLat: 12.9610,
          currentLng: 77.6120,
          safetyScore: 98.5
        }
      }
    }
  });

  // Admin Account
  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@intelliroute.com',
      password: hashedPassword,
      name: 'System Administrator',
      role: 'ADMIN'
    }
  });

  // 2. Create Warehouses
  console.log('[Seed] Generating warehouses...');
  await prisma.warehouse.createMany({
    data: [
      {
        name: 'Indiranagar Central Hub',
        address: '100 Feet Rd, Indiranagar, Bangalore',
        latitude: 12.9719,
        longitude: 77.6412
      },
      {
        name: 'Bangalore North Hub',
        address: 'Sahakar Nagar, Hebbal, Bangalore',
        latitude: 13.0280,
        longitude: 77.5900
      },
      {
        name: 'Koramangala South Hub',
        address: '80 Feet Rd, Koramangala, Bangalore',
        latitude: 12.9352,
        longitude: 77.6245
      }
    ]
  });

  // 3. Create Safety Zones
  console.log('[Seed] Generating safety zones...');
  await prisma.safetyZone.createMany({
    data: [
      {
        name: 'Commercial Street High Crowd Zone',
        centerLat: 12.9814,
        centerLng: 77.6050,
        radius: 600,
        crimeRate: 0.2,
        streetLightsScore: 0.9,
        policeStationDistance: 0.3,
        crowdDensity: 0.9,
        safetyScore: 85.0
      },
      {
        name: 'Hebbal Flyover Unlit Stretch',
        centerLat: 13.0350,
        centerLng: 77.5970,
        radius: 800,
        crimeRate: 0.55,
        streetLightsScore: 0.3,
        policeStationDistance: 2.1,
        crowdDensity: 0.15,
        safetyScore: 40.0
      }
    ]
  });

  console.log('[Seed] Seed completed successfully!');
  console.log(`- Customer User: ${customerUser.email}`);
  console.log(`- Rider User: ${riderUser.email}`);
  console.log(`- Admin User: ${adminUser.email}`);
}

main()
  .catch((e) => {
    console.error('[Seed] Error running seed script:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
