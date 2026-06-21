const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Clean up database
  await prisma.review.deleteMany({});
  await prisma.orderItem.deleteMany({});
  await prisma.order.deleteMany({});
  await prisma.earnings.deleteMany({});
  await prisma.deliveryKyc.deleteMany({});
  await prisma.deliveryLocation.deleteMany({});
  await prisma.address.deleteMany({});
  await prisma.menuItem.deleteMany({});
  await prisma.restaurant.deleteMany({});
  await prisma.coupon.deleteMany({});
  await prisma.user.deleteMany({});

  // 1. Create Users
  const passwordHash = await bcrypt.hash('password123', 10);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@somato.com',
      passwordHash,
      name: 'Somato Admin',
      phone: '9999999999',
      role: 'ADMIN',
      referralCode: 'ADMIN123',
    },
  });

  const customer = await prisma.user.create({
    data: {
      email: 'customer@somato.com',
      passwordHash,
      name: 'John Doe',
      phone: '9876543210',
      role: 'CUSTOMER',
      referralCode: 'JOHNDOE5',
      loyaltyPoints: 120,
    },
  });

  const restaurantOwner = await prisma.user.create({
    data: {
      email: 'restaurant@somato.com',
      passwordHash,
      name: 'Chef Mario',
      phone: '9123456780',
      role: 'RESTAURANT',
      referralCode: 'MARIO777',
    },
  });

  const deliveryPartner = await prisma.user.create({
    data: {
      email: 'delivery@somato.com',
      passwordHash,
      name: 'Rider Swift',
      phone: '8123456789',
      role: 'DELIVERY',
      referralCode: 'RIDER555',
    },
  });

  console.log('Users created successfully!');

  // 2. Customer Addresses
  const address1 = await prisma.address.create({
    data: {
      userId: customer.id,
      title: 'Home',
      street: 'Flat 405, Green Glen Layout, Bellandur',
      city: 'Bangalore',
      state: 'Karnataka',
      postalCode: '560103',
      latitude: 12.9279,
      longitude: 77.6801,
    },
  });

  const address2 = await prisma.address.create({
    data: {
      userId: customer.id,
      title: 'Office',
      street: '12th Floor, Tower C, RMZ Eco Space',
      city: 'Bangalore',
      state: 'Karnataka',
      postalCode: '560103',
      latitude: 12.9262,
      longitude: 77.6762,
    },
  });

  console.log('Addresses created successfully!');

  // 3. Coupons
  await prisma.coupon.createMany({
    data: [
      {
        code: 'SOMATO50',
        discountType: 'PERCENTAGE',
        discountValue: 50,
        minOrderValue: 200,
        maxDiscount: 100,
        activeUntil: new Date('2027-12-31'),
        isActive: true,
      },
      {
        code: 'WELCOME100',
        discountType: 'FIXED',
        discountValue: 100,
        minOrderValue: 300,
        activeUntil: new Date('2027-12-31'),
        isActive: true,
      },
      {
        code: 'VEGPOWER',
        discountType: 'PERCENTAGE',
        discountValue: 15,
        minOrderValue: 150,
        activeUntil: new Date('2027-12-31'),
        isActive: true,
      },
    ],
  });

  console.log('Coupons created successfully!');

  // 4. Create Restaurants & Menu Items
  const restaurantData = [
    {
      name: 'Pizza Palazzo',
      description: 'Gourmet hand-tossed Italian pizzas and garlic bread.',
      address: '22nd Main Road, HSR Layout Sector 1',
      city: 'Bangalore',
      logoUrl: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=150',
      bannerUrl: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800',
      cuisineTypes: ['Italian', 'Fast Food', 'Pizza'],
      isVeg: false,
      isNonVeg: true,
      rating: 4.5,
      ratingCount: 320,
      deliveryTimeEst: 25,
      deliveryFeeBase: 35.0,
      distanceEst: 2.1,
      commissionRate: 12.0,
      menuItems: [
        {
          name: 'Margherita Pizza',
          description: 'Classic cheese and fresh basil tomato sauce base.',
          price: 249.0,
          category: 'Mains',
          isVeg: true,
          imageUrl: 'https://images.unsplash.com/photo-1604068549290-dea0e4a305ca?w=400',
        },
        {
          name: 'Spicy Chicken Feast Pizza',
          description: 'Spiced chicken chunk, capsicum, onions, and red paprika.',
          price: 399.0,
          category: 'Mains',
          isVeg: false,
          imageUrl: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=400',
        },
        {
          name: 'Garlic Breadsticks',
          description: 'Garlic butter brushed fresh baked breadsticks served with dip.',
          price: 129.0,
          category: 'Starters',
          isVeg: true,
          imageUrl: 'https://images.unsplash.com/photo-1544982503-9f984c14501a?w=400',
        },
        {
          name: 'Choco Lava Cake',
          description: 'Warm liquid chocolate core in soft chocolate cake.',
          price: 99.0,
          category: 'Desserts',
          isVeg: true,
          imageUrl: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=400',
        },
      ],
    },
    {
      name: 'Tandoori Junction',
      description: 'Authenic clay-oven tandoori starters and delicious curries.',
      address: 'Near Outer Ring Road, Bellandur',
      city: 'Bangalore',
      logoUrl: 'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?w=150',
      bannerUrl: 'https://images.unsplash.com/photo-1585938338392-50a59970d2ee?w=800',
      cuisineTypes: ['North Indian', 'Tandoor', 'Biryani'],
      isVeg: false,
      isNonVeg: true,
      rating: 4.3,
      ratingCount: 450,
      deliveryTimeEst: 35,
      deliveryFeeBase: 40.0,
      distanceEst: 1.2,
      commissionRate: 10.0,
      menuItems: [
        {
          name: 'Butter Chicken Masala',
          description: 'Tandoori grilled chicken cooked in smooth rich butter tomato gravy.',
          price: 320.0,
          category: 'Mains',
          isVeg: false,
          imageUrl: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=400',
        },
        {
          name: 'Paneer Tikka Angara',
          description: 'Spicy marinated cottage cheese cubes cooked in tandoor.',
          price: 260.0,
          category: 'Starters',
          isVeg: true,
          imageUrl: 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=400',
        },
        {
          name: 'Garlic Naan',
          description: 'Leavened clay-oven flatbread sprinkled with minced garlic.',
          price: 60.0,
          category: 'Mains',
          isVeg: true,
          imageUrl: 'https://images.unsplash.com/photo-1601050690597-df056fb4ce78?w=400',
        },
        {
          name: 'Gulab Jamun (2 Pcs)',
          description: 'Deep fried milk dumplings soaked in cardamom sugar syrup.',
          price: 70.0,
          category: 'Desserts',
          isVeg: true,
          imageUrl: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=400',
        },
      ],
    },
    {
      name: 'South Taste Walk',
      description: 'Crispy dosas, idli, wada, and filter coffee.',
      address: 'Green Glen Road, Bellandur',
      city: 'Bangalore',
      logoUrl: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=150',
      bannerUrl: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=800',
      cuisineTypes: ['South Indian', 'Healthy Food'],
      isVeg: true,
      isNonVeg: false,
      rating: 4.6,
      ratingCount: 180,
      deliveryTimeEst: 15,
      deliveryFeeBase: 20.0,
      distanceEst: 0.8,
      commissionRate: 8.0,
      menuItems: [
        {
          name: 'Masala Dosa',
          description: 'Golden crispy rice crepe stuffed with spiced potato mash served with chutney and sambar.',
          price: 110.0,
          category: 'Mains',
          isVeg: true,
          imageUrl: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=400',
        },
        {
          name: 'Ghee Podi Idli (1 Plate)',
          description: 'Spongy soft mini idlis tossed in gun powder (podi) and pure ghee.',
          price: 90.0,
          category: 'Starters',
          isVeg: true,
          imageUrl: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=400',
        },
        {
          name: 'Filter Coffee',
          description: 'Traditional hot frothy chicory-blended milk coffee.',
          price: 45.0,
          category: 'Beverages',
          isVeg: true,
          imageUrl: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=400',
        },
      ],
    },
  ];

  for (const r of restaurantData) {
    const restaurant = await prisma.restaurant.create({
      data: {
        ownerId: restaurantOwner.id,
        name: r.name,
        description: r.description,
        address: r.address,
        city: r.city,
        logoUrl: r.logoUrl,
        bannerUrl: r.bannerUrl,
        cuisineTypes: r.cuisineTypes.join(', '),
        isVeg: r.isVeg,
        isNonVeg: r.isNonVeg,
        rating: r.rating,
        ratingCount: r.ratingCount,
        deliveryTimeEst: r.deliveryTimeEst,
        deliveryFeeBase: r.deliveryFeeBase,
        distanceEst: r.distanceEst,
        commissionRate: r.commissionRate,
      },
    });

    for (const item of r.menuItems) {
      await prisma.menuItem.create({
        data: {
          restaurantId: restaurant.id,
          name: item.name,
          description: item.description,
          price: item.price,
          category: item.category,
          isVeg: item.isVeg,
          imageUrl: item.imageUrl,
        },
      });
    }
  }

  // 5. Initialize Delivery Location and KYC for demo delivery partner
  await prisma.deliveryKyc.create({
    data: {
      deliveryPartnerId: deliveryPartner.id,
      documentType: 'DRIVING_LICENSE',
      documentNumber: 'KA-53-2023-0192837',
      documentUrl: 'https://images.unsplash.com/photo-1554774853-aae0a22c8aa4?w=400',
      status: 'APPROVED',
    },
  });

  await prisma.deliveryLocation.create({
    data: {
      deliveryPartnerId: deliveryPartner.id,
      latitude: 12.9279,
      longitude: 77.6801,
      isOnline: true,
    },
  });

  console.log('Restaurants, menu items, and delivery data seeded successfully!');
  console.log('Database seeding finished.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
