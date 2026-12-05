import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const IMAGE_POOLS: Record<string, string[]> = {
  Kaos: [
    "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1503341504253-dff4815485f1?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=600&q=75",
  ],
  Kemeja: [
    "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1589310243389-96a5483213a8?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1607345366928-199ea26cfe3e?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1620012253295-c15cc3e65df4?auto=format&fit=crop&w=600&q=75",
  ],
  Hoodie: [
    "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1614975059251-992f11792b9f?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1509942774463-acf339cf87d5?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=600&q=75",
  ],
  Outerwear: [
    "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1548126032-079a0fb0099d?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1544022613-e87ca75a784a?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1539533113208-f6df8cc8b543?auto=format&fit=crop&w=600&q=75",
    "https://images.unsplash.com/photo-1523205771623-e0faa4d2813d?auto=format&fit=crop&w=600&q=75",
  ],
};

const STYLES_BY_CAT: Record<string, string[]> = {
  Kaos: [
    "Heavyweight Oversized Tee",
    "Boxy Pocket Tee",
    "Essential Combed 24s Tee",
    "Drop Shoulder Graphic Tee",
    "Relaxed Ribbed Neck Tee",
    "Vintage Washed Cotton Tee",
    "Striped Daily Knit Tee",
    "Minimal Chest Logo Tee",
    "Long Sleeve Waffle Tee",
    "Raglan Heritage Tee",
    "Mock Neck Heavy Tee",
    "Garment Dyed Basic Tee",
    "Archival Studio Tee",
  ],
  Kemeja: [
    "Linen Camp Collar Shirt",
    "Oxford Relaxed Button Shirt",
    "Cuban Resort Short Shirt",
    "Twill Utility Overshirt",
    "Striped Poplin Daily Shirt",
    "Chambray Workwear Shirt",
    "Soft Flannel Plaid Shirt",
    "Mandarin Collar Linen Shirt",
    "Crisp Broadcloth Office Shirt",
    "Textured Seersucker Shirt",
    "Boxy Pocket Work Shirt",
    "Washed Denim Casual Shirt",
    "Resort Rayon Print Shirt",
  ],
  Hoodie: [
    "Boxy Heavy Fleece Hoodie",
    "Full Zip Charcoal Hoodie",
    "French Terry Crewneck",
    "Half-Zip Pullover Sweatshirt",
    "Oversized Washed Hoodie",
    "Minimal Embroidered Hoodie",
    "Drop Shoulder Thermal Hoodie",
    "Athletic Ribbed Sweatshirt",
    "Heavyweight Raglan Hoodie",
    "Double Hood Street Hoodie",
    "Garment Dyed Crewneck",
    "Brushed Cotton Zip Hoodie",
  ],
  Outerwear: [
    "Utility Canvas Work Jacket",
    "Minimal Coach Overshirt",
    "Water-Repellent Windbreaker",
    "Harrington Cotton Jacket",
    "Corduroy Trucker Jacket",
    "Nylon Track Bomber Jacket",
    "Quilted Liner Vest",
    "Relaxed Denim Jacket",
    "Field Multi-Pocket Parka",
    "Wool Blend Shacket",
    "Cropped Twill Blouson",
    "Matte Shell Rain Jacket",
  ],
};

const COLOR_PAIRS: [string, string][] = [
  ["Hitam", "Putih"],
  ["Cream", "Olive"],
  ["Charcoal", "Navy"],
  ["Sage", "Khaki"],
  ["Hitam", "Abu"],
  ["Coklat", "Cream"],
];

const SIZES = ["M", "L", "XL"];

const BASE_PRICES: Record<string, number> = {
  Kaos: 129000,
  Kemeja: 219000,
  Hoodie: 279000,
  Outerwear: 349000,
};

async function main() {
  console.log("Preparing categories...");
  const catNames = ["Kaos", "Kemeja", "Hoodie", "Outerwear"];
  const catMap: Record<string, string> = {};

  for (let i = 0; i < catNames.length; i++) {
    const name = catNames[i];
    const slug = name.toLowerCase();
    const cat = await prisma.category.upsert({
      where: { slug },
      update: {},
      create: { name, slug, sortOrder: i + 1 },
    });
    catMap[name] = cat.id;
  }

  console.log("Preparing bulk insert for 50 products & 300 SKUs...");

  const existingSpus = new Set(
    (await prisma.product.findMany({ select: { spuCode: true } }))
      .map((p) => p.spuCode)
      .filter(Boolean)
  );

  const productsBatch: {
    spuCode: string;
    slug: string;
    name: string;
    category: string;
    categoryId: string;
    price: number;
    stock: number;
    sizes: string;
    description: string;
    imageUrl: string;
    images: string[];
    isActive: boolean;
  }[] = [];

  const skuSpecsBySpu = new Map<
    string,
    { skuCode: string; color: string; size: string; price: number; stock: number; imageUrl: string }[]
  >();

  let count = 0;
  for (const catName of catNames) {
    const styles = STYLES_BY_CAT[catName];
    const pool = IMAGE_POOLS[catName];
    const catPrefix = catName.slice(0, 3).toUpperCase();

    for (let i = 0; i < styles.length; i++) {
      if (count >= 50) break;
      count++;

      const styleName = styles[i];
      const spuCode = `WF-${catPrefix}-${String(count).padStart(3, "0")}`;
      if (existingSpus.has(spuCode)) continue;

      const slug = `perf-${spuCode.toLowerCase()}-${styleName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")}`;

      const [colorA, colorB] = COLOR_PAIRS[count % COLOR_PAIRS.length];
      const imgA = pool[i % pool.length];
      const imgB = pool[(i + 2) % pool.length];
      const imgC = pool[(i + 4) % pool.length];
      const basePrice = BASE_PRICES[catName] + (count % 5) * 10000;

      const skus = [
        ...SIZES.map((sz, sIdx) => ({
          skuCode: `${spuCode}-${colorA.slice(0, 3).toUpperCase()}-${sz}`,
          color: colorA,
          size: sz,
          price: basePrice + (sz === "XL" ? 10000 : 0),
          stock: 6 + ((count + sIdx * 3) % 18),
          imageUrl: imgA,
        })),
        ...SIZES.map((sz, sIdx) => ({
          skuCode: `${spuCode}-${colorB.slice(0, 3).toUpperCase()}-${sz}`,
          color: colorB,
          size: sz,
          price: basePrice + (sz === "XL" ? 10000 : 0),
          stock: 4 + ((count + sIdx * 5) % 15),
          imageUrl: imgB,
        })),
      ];

      const totalStock = skus.reduce((sum, s) => sum + s.stock, 0);

      productsBatch.push({
        spuCode,
        slug,
        name: `${styleName} Series ${String(count).padStart(2, "0")}`,
        category: catName,
        categoryId: catMap[catName],
        price: basePrice,
        stock: totalStock,
        sizes: SIZES.join(","),
        description: `${styleName} koleksi WEARFOLIO berbahan premium yang sejuk, awet, dan berpotongan rapi. Tersedia dalam varian warna ${colorA} dan ${colorB} untuk gaya harian modern.`,
        imageUrl: imgA,
        images: [imgA, imgB, imgC],
        isActive: true,
      });

      skuSpecsBySpu.set(spuCode, skus);
    }
  }

  if (productsBatch.length > 0) {
    await prisma.product.createMany({ data: productsBatch, skipDuplicates: true });
    const inserted = await prisma.product.findMany({
      where: { spuCode: { in: productsBatch.map((p) => p.spuCode) } },
      select: { id: true, spuCode: true },
    });

    const skusBatch: {
      productId: string;
      skuCode: string;
      color: string;
      size: string;
      price: number;
      stock: number;
      imageUrl: string;
    }[] = [];

    for (const prod of inserted) {
      if (!prod.spuCode) continue;
      const specs = skuSpecsBySpu.get(prod.spuCode) || [];
      for (const s of specs) {
        skusBatch.push({ productId: prod.id, ...s });
      }
    }

    if (skusBatch.length > 0) {
      await prisma.productSku.createMany({ data: skusBatch, skipDuplicates: true });
    }
  }

  const totalProducts = await prisma.product.count();
  const totalSkus = await prisma.productSku.count();
  console.log(`Done! Total Products in Supabase: ${totalProducts} | Total SKUs: ${totalSkus}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
