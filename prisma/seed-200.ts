import { PrismaClient } from "@prisma/client";
import crypto from "crypto";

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
    "Drop Shoulder Studio Tee",
    "Relaxed Ribbed Neck Tee",
    "Vintage Washed Cotton Tee",
    "Striped Daily Knit Tee",
    "Minimal Chest Pocket Tee",
    "Long Sleeve Waffle Tee",
    "Raglan Heritage Tee",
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
    "Crisp Broadcloth Shirt",
    "Textured Seersucker Shirt",
  ],
  Hoodie: [
    "Boxy Heavy Fleece Hoodie",
    "Full Zip Charcoal Hoodie",
    "French Terry Crewneck",
    "Half Zip Pullover Sweatshirt",
    "Oversized Washed Hoodie",
    "Minimal Embroidered Hoodie",
    "Drop Shoulder Thermal Hoodie",
    "Athletic Ribbed Sweatshirt",
    "Heavyweight Raglan Hoodie",
    "Double Hood Street Hoodie",
  ],
  Outerwear: [
    "Utility Canvas Work Jacket",
    "Minimal Coach Overshirt",
    "Water Repellent Windbreaker",
    "Harrington Cotton Jacket",
    "Corduroy Trucker Jacket",
    "Nylon Track Bomber Jacket",
    "Quilted Liner Vest",
    "Relaxed Denim Jacket",
    "Field Multi Pocket Parka",
    "Wool Blend Shacket",
  ],
};

const EDITIONS = ["Core", "Studio", "Archive", "Reserve", "Daily", "Edition"];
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
const CAT_PREFIX: Record<string, string> = {
  Kaos: "TEE",
  Kemeja: "SHR",
  Hoodie: "HDY",
  Outerwear: "OUT",
};

function makeId() {
  return "c" + crypto.randomBytes(12).toString("hex");
}

async function main() {
  const TARGET_TOTAL = 200;
  const currentCount = await prisma.product.count();
  const needed = Math.max(0, TARGET_TOTAL - currentCount);

  if (needed === 0) {
    console.log(`Already have ${currentCount} products (>= ${TARGET_TOTAL}).`);
    return;
  }

  console.log(`Current products: ${currentCount}. Seeding ${needed} more to reach ${TARGET_TOTAL}...`);

  const dbCats = await prisma.category.findMany();
  const catMap = new Map(dbCats.map((c) => [c.name, c.id]));
  const catNames = ["Kaos", "Kemeja", "Hoodie", "Outerwear"];

  const productRows: {
    id: string;
    spuCode: string;
    slug: string;
    name: string;
    category: string;
    categoryId: string | null;
    price: number;
    stock: number;
    sizes: string;
    description: string;
    imageUrl: string;
    images: string[];
    isActive: boolean;
  }[] = [];

  const skuRows: {
    id: string;
    productId: string;
    skuCode: string;
    color: string;
    size: string;
    price: number;
    stock: number;
    imageUrl: string;
  }[] = [];

  const startNum = currentCount + 1;

  for (let i = 0; i < needed; i++) {
    const seq = startNum + i;
    const cat = catNames[i % catNames.length];
    const styles = STYLES_BY_CAT[cat];
    const style = styles[Math.floor(i / catNames.length) % styles.length];
    const edition = EDITIONS[Math.floor(i / (catNames.length * styles.length)) % EDITIONS.length];
    const numPad = String(seq).padStart(3, "0");

    const spuCode = `WF-${CAT_PREFIX[cat]}-${numPad}`;
    const name = `${style} ${edition} #${numPad}`;
    const slug = `wf-${CAT_PREFIX[cat].toLowerCase()}-${numPad}-${style
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")}`;

    const pool = IMAGE_POOLS[cat];
    const img1 = pool[i % pool.length];
    const img2 = pool[(i + 2) % pool.length];
    const img3 = pool[(i + 4) % pool.length];
    const colors = COLOR_PAIRS[i % COLOR_PAIRS.length];
    const basePrice = BASE_PRICES[cat] + (i % 5) * 10000;

    const prodId = makeId();
    let totalStock = 0;

    colors.forEach((color, cIdx) => {
      const skuImg = cIdx === 0 ? img1 : img2;
      const colorCode = color.slice(0, 3).toUpperCase();
      SIZES.forEach((size, sIdx) => {
        const stock = 5 + ((i * 3 + cIdx * 7 + sIdx * 5) % 25);
        totalStock += stock;
        skuRows.push({
          id: makeId(),
          productId: prodId,
          skuCode: `${spuCode}-${colorCode}-${size}`,
          color,
          size,
          price: basePrice + (size === "XL" ? 10000 : 0),
          stock,
          imageUrl: skuImg,
        });
      });
    });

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
    });
  }

  const t0 = Date.now();
  await prisma.product.createMany({ data: productRows, skipDuplicates: true });
  await prisma.productSku.createMany({ data: skuRows, skipDuplicates: true });

  const [finalProducts, finalSkus] = await Promise.all([
    prisma.product.count(),
    prisma.productSku.count(),
  ]);

  console.log(
    `Done in ${Date.now() - t0}ms! Database now has ${finalProducts} products and ${finalSkus} SKUs.`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
