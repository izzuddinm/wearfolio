import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const sampleProducts = [
  {
    slug: "oversized-heavyweight-tee-black",
    name: "Oversized Heavyweight Tee - Black",
    category: "Kaos",
    price: 149000,
    stock: 32,
    sizes: "S,M,L,XL",
    description:
      "Kaos oversized berbahan katun combed 24s heavyweight (240 GSM) yang sejuk, jatuh rapi, dan tidak mudah melar. Cocok untuk gaya harian minimalis.",
    imageUrl:
      "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=900&q=80",
    isActive: true,
  },
  {
    slug: "linen-camp-collar-shirt-cream",
    name: "Linen Camp Collar Shirt - Cream",
    category: "Kemeja",
    price: 229000,
    stock: 18,
    sizes: "S,M,L,XL",
    description:
      "Kemeja kerah camp berbahan cotton-linen blend yang breathable dan ringan. Potongan relaxed fit untuk tampilan smart-casual maupun santai.",
    imageUrl:
      "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=900&q=80",
    isActive: true,
  },
  {
    slug: "boxy-zip-hoodie-charcoal",
    name: "Boxy Zip Hoodie - Charcoal",
    category: "Hoodie",
    price: 319000,
    stock: 14,
    sizes: "M,L,XL",
    description:
      "Hoodie potongan boxy dengan bahan fleece cotton 330 GSM lembut di bagian dalam dan ritsleting metal YKK. Hangat tanpa terasa gerah.",
    imageUrl:
      "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=80",
    isActive: true,
  },
  {
    slug: "oxford-relaxed-shirt-white",
    name: "Oxford Relaxed Shirt - White",
    category: "Kemeja",
    price: 249000,
    stock: 25,
    sizes: "S,M,L,XL",
    description:
      "Kemeja Oxford klasik berwarna putih bersih dengan tekstur kain kokoh namun tetap nyaman dipakai seharian untuk kerja maupun hangout.",
    imageUrl:
      "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=900&q=80",
    isActive: true,
  },
  {
    slug: "essential-cotton-tee-white",
    name: "Essential Cotton Tee - Off White",
    category: "Kaos",
    price: 139000,
    stock: 40,
    sizes: "S,M,L,XL",
    description:
      "Kaos basic warna off-white dengan jahitan rapi dan rib leher tebal. Pilihan wajib untuk layering maupun dipakai langsung.",
    imageUrl:
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80",
    isActive: true,
  },
  {
    slug: "utility-work-jacket-olive",
    name: "Utility Work Jacket - Olive",
    category: "Outerwear",
    price: 389000,
    stock: 10,
    sizes: "M,L,XL",
    description:
      "Jaket kerja bergaya minimalis berbahan kanvas twill katun dengan 3 saku fungsional dan kancing matte. Tahan lama dan mudah dipadukan.",
    imageUrl:
      "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=80",
    isActive: true,
  },
  {
    slug: "french-terry-crewneck-grey",
    name: "French Terry Crewneck - Heather Grey",
    category: "Hoodie",
    price: 269000,
    stock: 20,
    sizes: "S,M,L,XL",
    description:
      "Sweater crewneck berbahan French Terry yang ringan, lembut, dan cocok untuk cuaca tropis maupun ruangan ber-AC.",
    imageUrl:
      "https://images.unsplash.com/photo-1614975059251-992f11792b9f?auto=format&fit=crop&w=900&q=80",
    isActive: true,
  },
  {
    slug: "coach-overshirt-black",
    name: "Minimal Coach Overshirt - Black",
    category: "Outerwear",
    price: 349000,
    stock: 12,
    sizes: "M,L,XL",
    description:
      "Outerwear overshirt hitam berbahan water-repellent matte nylon yang ringan dan modern. Praktis untuk mobilitas harian.",
    imageUrl:
      "https://images.unsplash.com/photo-1548126032-079a0fb0099d?auto=format&fit=crop&w=900&q=80",
    isActive: true,
  },
];

async function main() {
  console.log("Seeding Wearfolio database...");

  // 1. Super Admin
  const passwordHash = await bcrypt.hash("admin123", 10);
  await prisma.adminUser.upsert({
    where: { email: "admin@wearfolio.id" },
    update: {},
    create: {
      email: "admin@wearfolio.id",
      name: "Super Admin",
      passwordHash,
      role: "SUPER_ADMIN",
    },
  });

  // 2. Store Settings
  await prisma.storeSetting.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      storeName: "WEARFOLIO",
      whatsappNumber: "6285935362341",
      qrisImageUrl: "/images/qris-default.svg",
      qrisMerchantName: "WEARFOLIO OFFICIAL STORE",
      bankName: "BCA",
      bankAccountNumber: "1234567890",
      bankAccountHolder: "WEARFOLIO OFFICIAL",
    },
  });

  // 3. Products
  const createdProducts: Record<string, { id: string; name: string; price: number; imageUrl: string }> = {};
  for (const prod of sampleProducts) {
    const p = await prisma.product.upsert({
      where: { slug: prod.slug },
      update: {},
      create: prod,
    });
    createdProducts[prod.slug] = p;
  }

  // 4. Sample Orders for portfolio demo & /track testing
  const p1 = createdProducts["oversized-heavyweight-tee-black"];
  const p2 = createdProducts["linen-camp-collar-shirt-cream"];
  const p3 = createdProducts["boxy-zip-hoodie-charcoal"];

  await prisma.order.upsert({
    where: { orderCode: "WF-20261204-001" },
    update: {},
    create: {
      orderCode: "WF-20261204-001",
      customerName: "Raka Pratama",
      customerWhatsapp: "081299887766",
      shippingAddress: "Jl. Kemang Raya No. 18, Jakarta Selatan, DKI Jakarta 12730",
      notes: "Tolong dibungkus rapi ya min",
      totalAmount: p1.price + p2.price,
      status: "SHIPPED",
      stockDeducted: true,
      courier: "J&T Express",
      trackingNumber: "JP8829104421",
      items: {
        create: [
          {
            productId: p1.id,
            productName: p1.name,
            productImage: p1.imageUrl,
            size: "L",
            quantity: 1,
            price: p1.price,
          },
          {
            productId: p2.id,
            productName: p2.name,
            productImage: p2.imageUrl,
            size: "M",
            quantity: 1,
            price: p2.price,
          },
        ],
      },
    },
  });

  await prisma.order.upsert({
    where: { orderCode: "WF-20261204-002" },
    update: {},
    create: {
      orderCode: "WF-20261204-002",
      customerName: "Nadia Putri",
      customerWhatsapp: "081344556677",
      shippingAddress: "Jl. Dago Asri No. 42, Coblong, Bandung, Jawa Barat 40135",
      notes: "",
      totalAmount: p3.price,
      status: "PENDING_PAYMENT",
      stockDeducted: false,
      items: {
        create: [
          {
            productId: p3.id,
            productName: p3.name,
            productImage: p3.imageUrl,
            size: "L",
            quantity: 1,
            price: p3.price,
          },
        ],
      },
    },
  });

  console.log("Seed completed successfully!");
  console.log("Super Admin login: admin@wearfolio.id / admin123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
