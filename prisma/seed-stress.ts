import { Prisma, PrismaClient } from "@prisma/client";
import crypto from "crypto";

const prisma = new PrismaClient();

const IMAGE_POOLS: Record<string, string[]> = {
  Kaos: [
    "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1503341504253-dff4815485f1?auto=format&fit=crop&w=600&q=75",
  ],
  Kemeja: [
    "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1589310243389-96a5483213a8?auto=format&fit=crop&w=600&q=75",
  ],
  Hoodie: [
    "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1614975059251-992f11792b9f?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1509942774463-acf339cf87d5?auto=format&fit=crop&w=600&q=75",
  ],
  Outerwear: [
    "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1548126032-079a0fb0099d?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1544022613-e87ca75a784a?auto=format&fit=crop&w=600&q=75",
  ],
};

const STYLES_BY_CAT: Record<string, string[]> = {
  Kaos: [
    "Heavyweight Oversized Tee",
    "Boxy Pocket Tee",
    "Essential Combed 24s Tee",
    "Drop Shoulder Studio Tee",
    "Relaxed Ribbed Neck Tee",
  ],
  Kemeja: [
    "Linen Camp Collar Shirt",
    "Oxford Relaxed Button Shirt",
    "Cuban Resort Short Shirt",
    "Twill Utility Overshirt",
    "Striped Poplin Daily Shirt",
  ],
  Hoodie: [
    "Boxy Heavy Fleece Hoodie",
    "Full Zip Charcoal Hoodie",
    "French Terry Crewneck",
    "Half Zip Pullover Sweatshirt",
    "Oversized Washed Hoodie",
  ],
  Outerwear: [
    "Utility Canvas Work Jacket",
    "Minimal Coach Overshirt",
    "Water Repellent Windbreaker",
    "Harrington Cotton Jacket",
    "Corduroy Trucker Jacket",
  ],
};

const EDITIONS = ["Core", "Studio", "Archive", "Reserve", "Daily"];
const COLOR_PAIRS: [string, string][] = [
  ["Hitam", "Putih"],
  ["Cream", "Olive"],
  ["Charcoal", "Navy"],
  ["Sage", "Khaki"],
];
const SIZES = ["M", "L", "XL"];
const BASE_PRICES: Record<string, number> = {
  Kaos: 129000,
  Kemeja: 219000,
  Hoodie: 279000,
  Outerwear: 349000,
};
const CAT_PREFIX: Record<string, string> = {
  Kaos: "TEE",
  Kemeja: "SHR",
  Hoodie: "HDY",
  Outerwear: "OUT",
};

const FIRST_NAMES = [
  "Andi", "Budi", "Citra", "Dewi", "Eko", "Fajar", "Gita", "Hendra", "Intan", "Joko",
  "Kartika", "Lukman", "Maya", "Nadia", "Oki", "Putri", "Rizky", "Siti", "Taufik", "Wulan",
];
const LAST_NAMES = [
  "Pratama", "Santoso", "Wijaya", "Kusuma", "Saputra", "Lestari", "Hidayat", "Nugroho",
  "Ramadhan", "Permata", "Setiawan", "Maulana", "Anggraini", "Firmansyah", "Puspita",
];
const CITIES = [
  "Kota Jakarta Selatan, DKI Jakarta",
  "Kota Bandung, Jawa Barat",
  "Kota Surabaya, Jawa Timur",
  "Kota Tangerang Selatan, Banten",
  "Kota Semarang, Jawa Tengah",
  "Kota Yogyakarta, DI Yogyakarta",
  "Kota Medan, Sumatera Utara",
  "Kota Makassar, Sulawesi Selatan",
  "Kota Denpasar, Bali",
  "Kota Bekasi, Jawa Barat",
];
const COURIERS = ["JNE Reguler", "J&T Express", "SiCepat REG", "AnterAja", "Pos Indonesia"];
const STATUSES = [
  "COMPLETED",
  "COMPLETED",
  "COMPLETED",
  "COMPLETED",
  "SHIPPED",
  "SHIPPED",
  "PROCESSING",
  "PROCESSING",
  "PENDING_PAYMENT",
  "CANCELLED",
];

function makeId() {
  return "c" + crypto.randomBytes(12).toString("hex");
}

async function main() {
  const prodArg = process.argv.find((a) => a.startsWith("--products="));
  const orderArg = process.argv.find((a) => a.startsWith("--orders="));
  const TARGET_PRODUCTS = prodArg ? Number(prodArg.split("=")[1]) || 250 : 250;
  const TARGET_ORDERS = orderArg ? Number(orderArg.split("=")[1]) || 1000 : 1000;
  const tStart = Date.now();

  // 1. Seed products up to 250
  const currentProducts = await prisma.product.count();
  const neededProducts = Math.max(0, TARGET_PRODUCTS - currentProducts);

  if (neededProducts > 0) {
    console.log(`Seeding ${neededProducts} products (current: ${currentProducts} -> ${TARGET_PRODUCTS})...`);
    const dbCats = await prisma.category.findMany();
    const catMap = new Map(dbCats.map((c) => [c.name, c.id]));
    const catNames = ["Kaos", "Kemeja", "Hoodie", "Outerwear"];

    const productRows: Prisma.ProductCreateManyInput[] = [];
    const skuRows: Prisma.ProductSkuCreateManyInput[] = [];

    for (let i = 0; i < neededProducts; i++) {
      const seq = currentProducts + 1 + i;
      const cat = catNames[i % catNames.length];
      const styles = STYLES_BY_CAT[cat];
      const style = styles[Math.floor(i / catNames.length) % styles.length];
      const edition = EDITIONS[Math.floor(i / (catNames.length * styles.length)) % EDITIONS.length];
      const numPad = String(seq).padStart(3, "0");

      const spuCode = `WF${CAT_PREFIX[cat]}${numPad}`;
      const name = `${style} ${edition} #${numPad}`;
      const slug = `wf-${CAT_PREFIX[cat].toLowerCase()}-${numPad}-${style
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "")}`;

      const pool = IMAGE_POOLS[cat];
      const img1 = pool[i % pool.length];
      const img2 = pool[(i + 1) % pool.length];
      const img3 = pool[(i + 2) % pool.length];
      const colors = COLOR_PAIRS[i % COLOR_PAIRS.length];
      const basePrice = BASE_PRICES[cat] + (i % 5) * 10000;

      const prodId = makeId();
      let totalStock = 0;

      colors.forEach((color, cIdx) => {
        const skuImg = cIdx === 0 ? img1 : img2;
        const colorCode = color.slice(0, 3).toUpperCase();
        SIZES.forEach((size, sIdx) => {
          const stock = 8 + ((i * 3 + cIdx * 7 + sIdx * 5) % 25);
          totalStock += stock;
          skuRows.push({
            id: makeId(),
            productId: prodId,
            skuCode: `${spuCode}${colorCode}${size}`,
            color,
            size,
            price: basePrice + (size === "XL" ? 10000 : 0),
            stock,
            imageUrl: skuImg,
          });
        });
      });

      const createdAt = new Date(Date.now() - ((i % 45) + 1) * 86400_000);
      productRows.push({
        id: prodId,
        spuCode,
        slug,
        name,
        category: cat,
        categoryId: catMap.get(cat) ?? null,
        price: basePrice,
        stock: totalStock,
        sizes: SIZES.join(","),
        description: `${name} dari WEARFOLIO dibuat dari material katun pilihan dengan potongan rapi dan nyaman untuk aktivitas harian. Tersedia dalam varian warna ${colors.join(" dan ")} serta ukuran ${SIZES.join(", ")}.`,
        imageUrl: img1,
        images: [img1, img2, img3],
        isActive: true,
        createdAt,
      });
    }

    await prisma.product.createMany({ data: productRows, skipDuplicates: true });
    await prisma.productSku.createMany({ data: skuRows, skipDuplicates: true });
    console.log(`Products seeded in ${Date.now() - tStart}ms.`);
  } else {
    console.log(`Already have ${currentProducts} products (>= ${TARGET_PRODUCTS}).`);
  }

  // 2. Seed orders up to 1,000
  const currentOrders = await prisma.order.count();
  const neededOrders = Math.max(0, TARGET_ORDERS - currentOrders);

  if (neededOrders > 0) {
    console.log(`Seeding ${neededOrders} orders (current: ${currentOrders} -> ${TARGET_ORDERS})...`);
    const sampleProducts = await prisma.product.findMany({
      take: 100,
      include: { skus: { take: 3 } },
    });

    const now = Date.now();
    const orderRows: {
      id: string;
      orderCode: string;
      customerName: string;
      customerWhatsapp: string;
      shippingAddress: string;
      notes: string | null;
      totalAmount: number;
      status: string;
      stockDeducted: boolean;
      courier: string | null;
      trackingNumber: string | null;
      createdAt: Date;
      updatedAt: Date;
    }[] = [];

    const orderItemRows: {
      id: string;
      orderId: string;
      productId: string;
      skuId: string | null;
      skuCode: string | null;
      color: string | null;
      productName: string;
      productImage: string;
      size: string;
      quantity: number;
      price: number;
    }[] = [];

    for (let i = 0; i < neededOrders; i++) {
      const seq = currentOrders + 1 + i;
      // Spread orders realistically: 5% today, 20% last 7 days, 45% last 30 days, 30% 31-60 days
      let ageMs: number;
      if (i % 20 === 0) {
        ageMs = (i % 12) * 3600_000; // Today
      } else if (i % 5 === 0) {
        ageMs = (1 + (i % 6)) * 86400_000 + (i % 24) * 3600_000; // Last 7 days
      } else if (i % 2 === 0) {
        ageMs = (7 + (i % 23)) * 86400_000; // Last 30 days
      } else {
        ageMs = (30 + (i % 30)) * 86400_000; // 31-60 days ago
      }
      const createdAt = new Date(now - ageMs);
      const yy = String(createdAt.getUTCFullYear()).slice(-2);
      const mm = String(createdAt.getUTCMonth() + 1).padStart(2, "0");
      const dd = String(createdAt.getUTCDate()).padStart(2, "0");
      const orderCode = `WF${yy}${mm}${dd}${String(seq).padStart(6, "0")}`;

      const status = STATUSES[i % STATUSES.length];
      const stockDeducted = status === "PROCESSING" || status === "SHIPPED" || status === "COMPLETED";
      const hasShipping = status === "SHIPPED" || status === "COMPLETED";
      const courier = hasShipping ? COURIERS[i % COURIERS.length] : null;
      const trackingNumber = hasShipping
        ? `${courier!.replace(/[^A-Z]/gi, "").slice(0, 3).toUpperCase()}${yy}${mm}${dd}${String(seq).padStart(5, "0")}`
        : null;

      const orderId = makeId();
      const itemCount = (i % 3) + 1; // 1 to 3 items per order
      let totalAmount = 0;

      for (let j = 0; j < itemCount; j++) {
        const prod = sampleProducts[(i * 7 + j * 13) % sampleProducts.length];
        const sku = prod.skus[j % Math.max(1, prod.skus.length)];
        const qty = (j === 0 && i % 4 === 0) ? 2 : 1;
        const unitPrice = sku ? sku.price : prod.price;
        totalAmount += unitPrice * qty;

        orderItemRows.push({
          id: makeId(),
          orderId,
          productId: prod.id,
          skuId: sku?.id ?? null,
          skuCode: sku?.skuCode ?? null,
          color: sku?.color ?? "Hitam",
          productName: prod.name,
          productImage: prod.imageUrl,
          size: sku?.size ?? "L",
          quantity: qty,
          price: unitPrice,
        });
      }

      const first = FIRST_NAMES[i % FIRST_NAMES.length];
      const last = LAST_NAMES[Math.floor(i / FIRST_NAMES.length) % LAST_NAMES.length];
      const city = CITIES[i % CITIES.length];

      orderRows.push({
        id: orderId,
        orderCode,
        customerName: `${first} ${last}`,
        customerWhatsapp: `628${String(1100000000 + seq).slice(0, 10)}`,
        shippingAddress: `Jl. Merdeka No. ${(i % 150) + 1}, RT 0${(i % 9) + 1}/RW 0${(i % 5) + 1}, ${city}`,
        notes: i % 5 === 0 ? "Tolong packing rapi ya kak" : null,
        totalAmount,
        status,
        stockDeducted,
        courier,
        trackingNumber,
        createdAt,
        updatedAt: createdAt,
      });
    }

    // Batch insert in chunks of 250 for fast Supabase pooler performance
    const tOrder = Date.now();
    for (let i = 0; i < orderRows.length; i += 250) {
      await prisma.order.createMany({
        data: orderRows.slice(i, i + 250),
        skipDuplicates: true,
      });
    }
    for (let i = 0; i < orderItemRows.length; i += 500) {
      await prisma.orderItem.createMany({
        data: orderItemRows.slice(i, i + 500),
        skipDuplicates: true,
      });
    }
    console.log(`Seeded ${orderRows.length} orders & ${orderItemRows.length} order items in ${Date.now() - tOrder}ms.`);
  } else {
    console.log(`Already have ${currentOrders} orders (>= ${TARGET_ORDERS}).`);
  }

  const [finalProducts, finalSkus, finalOrders, finalOrderItems] = await Promise.all([
    prisma.product.count(),
    prisma.productSku.count(),
    prisma.order.count(),
    prisma.orderItem.count(),
  ]);

  console.log(
    `\nTOTAL IN DB (${Date.now() - tStart}ms): ${finalProducts} products | ${finalSkus} SKUs | ${finalOrders} orders | ${finalOrderItems} order items`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
