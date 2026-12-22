
const pool = require("../config/database");
const cloudinary = require("../config/cloudinary");

// ==========================================
// HELPER FUNCTIONS
// ==========================================

// Generate slug from product name
const generateSlug = (name) => {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
};

// Parse boolean values
const parseBoolean = (value, defaultValue = false) => {
  if (value === undefined || value === null || value === "") {
    return defaultValue;
  }

  if (typeof value === "boolean") {
    return value;
  }

  if (value === "true") return true;
  if (value === "false") return false;

  return null;
};

// Get product images
const getProductImages = (product) => {
  let gallery = product.image_gallery;

  if (typeof gallery === "string") {
    try {
      gallery = JSON.parse(gallery);
    } catch {
      gallery = [];
    }
  }

  if (Array.isArray(gallery) && gallery.length > 0) {
    return gallery;
  }

  if (product.image_url) {
    return [
      {
        url: product.image_url,
        public_id: product.image_public_id || null,
      },
    ];
  }

  return [];
};

// Upload images to Cloudinary
const uploadImagesToCloudinary = async (files) => {
  const uploadedImages = [];

  try {
    for (const file of files) {
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: "arkaz/products",
            resource_type: "image",
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );

        stream.end(file.buffer);
      });

      uploadedImages.push({
        url: result.secure_url,
        public_id: result.public_id,
      });
    }

    return uploadedImages;
  } catch (error) {
    await deleteCloudinaryImages(uploadedImages);
    throw error;
  }
};

// Delete images from Cloudinary
const deleteCloudinaryImages = async (images) => {
  if (!Array.isArray(images)) return;

  const publicIds = [
    ...new Set(
      images
        .map((image) => image.public_id)
        .filter(Boolean)
    ),
  ];

  for (const publicId of publicIds) {
    try {
      await cloudinary.uploader.destroy(publicId);
    } catch (error) {
      console.error(
        `Failed to delete Cloudinary image ${publicId}:`,
        error.message
      );
    }
  }
};

// ==========================================
// GET ACTIVE PRODUCTS (PUBLIC)
// ==========================================

const getProducts = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT *
       FROM products
       WHERE is_active = TRUE
       ORDER BY created_at DESC`
    );

    return res.status(200).json({
      success: true,
      products: result.rows,
    });
  } catch (error) {
    console.error("Get products error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch products.",
    });
  }
};

// ==========================================
// GET ALL PRODUCTS (ADMIN)
// ==========================================

const getAllProducts = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT *
       FROM products
       ORDER BY created_at DESC`
    );

    return res.status(200).json({
      success: true,
      products: result.rows,
    });
  } catch (error) {
    console.error("Get all products error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch products.",
    });
  }
};

// ==========================================
// GET PRODUCT BY ID (PUBLIC)
// ==========================================

const getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^\d+$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const result = await pool.query(
      `SELECT *
       FROM products
       WHERE id = $1 AND is_active = TRUE`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    return res.status(200).json({
      success: true,
      product: result.rows[0],
    });
  } catch (error) {
    console.error("Get product by ID error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch product.",
    });
  }
};

// ==========================================
// CREATE PRODUCT
// ==========================================

const createProduct = async (req, res) => {
  let uploadedImages = [];

  try {
    const {
      name,
      description,
      price,
      stock,
      category,
      material,
    } = req.body;

    if (
      !name ||
      !name.trim() ||
      price === undefined ||
      stock === undefined ||
      !category
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, price, stock, and category are required.",
      });
    }

    const parsedPrice = Number(price);
    const parsedStock = Number(stock);

    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      return res.status(400).json({
        success: false,
        message: "Price must be a valid non-negative number.",
      });
    }

    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      return res.status(400).json({
        success: false,
        message: "Stock must be a valid non-negative integer.",
      });
    }

    const isFeatured = parseBoolean(req.body.is_featured, false);

    if (isFeatured === null) {
      return res.status(400).json({
        success: false,
        message: "is_featured must be a boolean.",
      });
    }

    const slug = generateSlug(name);

    if (!slug) {
      return res.status(400).json({
        success: false,
        message: "Product name is invalid.",
      });
    }

    const files = req.files || [];

    if (files.length > 5) {
      return res.status(400).json({
        success: false,
        message: "A product can have a maximum of 5 images.",
      });
    }

    if (files.length > 0) {
      uploadedImages = await uploadImagesToCloudinary(files);
    }

    const imageUrl = uploadedImages[0]?.url || null;
    const imagePublicId = uploadedImages[0]?.public_id || null;
    const imageGallery = JSON.stringify(uploadedImages);

    const result = await pool.query(
      `INSERT INTO products (
        name,
        slug,
        description,
        price,
        stock,
        category,
        material,
        image_url,
        image_public_id,
        image_gallery,
        is_featured
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11)
      RETURNING *`,
      [
        name.trim(),
        slug,
        description || null,
        parsedPrice,
        parsedStock,
        category,
        material || null,
        imageUrl,
        imagePublicId,
        imageGallery,
        isFeatured,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Product created successfully.",
      product: result.rows[0],
    });
  } catch (error) {
    await deleteCloudinaryImages(uploadedImages);

    console.error("Create product error:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Product slug already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create product.",
    });
  }
};

// ==========================================
// UPDATE PRODUCT
// ==========================================

const updateProduct = async (req, res) => {
  let uploadedImages = [];

  try {
    const { id } = req.params;

    if (!/^\d+$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const existingResult = await pool.query(
      `SELECT * FROM products WHERE id = $1`,
      [id]
    );

    if (existingResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    const existingProduct = existingResult.rows[0];

    const {
      name = existingProduct.name,
      description = existingProduct.description,
      price = existingProduct.price,
      stock = existingProduct.stock,
      category = existingProduct.category,
      material = existingProduct.material,
    } = req.body;

    if (typeof name !== "string" || !name.trim() || typeof category !== "string" || !category.trim()) {
      return res.status(400).json({
        success: false,
        message: "Name and category are required.",
      });
    }

    const parsedPrice = Number(price);
    const parsedStock = Number(stock);

    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      return res.status(400).json({
        success: false,
        message: "Price must be a valid non-negative number.",
      });
    }

    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      return res.status(400).json({
        success: false,
        message: "Stock must be a valid non-negative integer.",
      });
    }

    const isFeatured = parseBoolean(
      req.body.is_featured,
      existingProduct.is_featured
    );

    if (isFeatured === null) {
      return res.status(400).json({
        success: false,
        message: "is_featured must be a boolean.",
      });
    }

    const slug = generateSlug(name);
    const oldImages = getProductImages(existingProduct);

    let keptImages = oldImages;

    if (req.body.existing_images !== undefined) {
      let keepPublicIds;

      try {
        keepPublicIds = JSON.parse(req.body.existing_images);
      } catch {
        return res.status(400).json({
          success: false,
          message: "Invalid existing_images format.",
        });
      }

      if (
        !Array.isArray(keepPublicIds) ||
        !keepPublicIds.every((imageId) => typeof imageId === "string")
      ) {
        return res.status(400).json({
          success: false,
          message: "existing_images must be an array of public IDs.",
        });
      }

      const oldPublicIds = oldImages
        .map((image) => image.public_id)
        .filter(Boolean);

      if (
        keepPublicIds.some((publicId) => !oldPublicIds.includes(publicId)) ||
        new Set(keepPublicIds).size !== keepPublicIds.length
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid existing image selection.",
        });
      }

      keptImages = oldImages.filter((image) =>
        keepPublicIds.includes(image.public_id)
      );
    }

    const newFiles = req.files || [];
    const totalImages = keptImages.length + newFiles.length;

    if (totalImages > 5) {
      return res.status(400).json({
        success: false,
        message: "A product can have a maximum of 5 images.",
      });
    }

    if (newFiles.length > 0) {
      uploadedImages = await uploadImagesToCloudinary(newFiles);
    }

    const finalImages = [...keptImages, ...uploadedImages];

    const imageUrl = finalImages[0]?.url || null;
    const imagePublicId = finalImages[0]?.public_id || null;
    const imageGallery = JSON.stringify(finalImages);

    const result = await pool.query(
      `UPDATE products
       SET
         name = $1,
         slug = $2,
         description = $3,
         price = $4,
         stock = $5,
         category = $6,
         material = $7,
         image_url = $8,
         image_public_id = $9,
         image_gallery = $10::jsonb,
         is_featured = $11,
         updated_at = NOW()
       WHERE id = $12
       RETURNING *`,
      [
        name.trim(),
        slug,
        description || null,
        parsedPrice,
        parsedStock,
        category,
        material || null,
        imageUrl,
        imagePublicId,
        imageGallery,
        isFeatured,
        id,
      ]
    );

    const keptPublicIds = new Set(
      keptImages.map((image) => image.public_id).filter(Boolean)
    );

    const removedImages = oldImages.filter(
      (image) => image.public_id && !keptPublicIds.has(image.public_id)
    );

    await deleteCloudinaryImages(removedImages);

    return res.status(200).json({
      success: true,
      message: "Product updated successfully.",
      product: result.rows[0],
    });
  } catch (error) {
    await deleteCloudinaryImages(uploadedImages);

    console.error("Update product error:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Product slug already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update product.",
    });
  }
};

// ==========================================
// DELETE PRODUCT (SOFT DELETE)
// ==========================================

const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^\d+$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const result = await pool.query(
      `UPDATE products
       SET is_active = FALSE,
           updated_at = NOW()
       WHERE id = $1 AND is_active = TRUE
       RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Active product not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product archived successfully.",
      product: result.rows[0],
    });
  } catch (error) {
    console.error("Delete product error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to archive product.",
    });
  }
};

// ==========================================
// RESTORE PRODUCT
// ==========================================

const restoreProduct = async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^\d+$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const result = await pool.query(
      `UPDATE products
       SET is_active = TRUE,
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product restored successfully.",
      product: result.rows[0],
    });
  } catch (error) {
    console.error("Restore product error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to restore product.",
    });
  }
};

// ==========================================
// ADJUST PRODUCT STOCK
// ==========================================

const adjustProductStock = async (req, res) => {
  const { id } = req.params;
  const { action, quantity, note } = req.body;

  if (!/^\d+$/.test(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid product ID.",
    });
  }

  if (!["in", "out"].includes(action)) {
    return res.status(400).json({
      success: false,
      message: "Action must be either 'in' or 'out'.",
    });
  }

  const parsedQuantity = Number(quantity);

  if (
    !Number.isSafeInteger(parsedQuantity) ||
    parsedQuantity <= 0
  ) {
    return res.status(400).json({
      success: false,
      message: "Quantity must be a positive integer.",
    });
  }

  if (typeof note !== "string" || !note.trim()) {
    return res.status(400).json({
      success: false,
      message: "Adjustment reason is required.",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Lock product row to prevent concurrent stock changes
    const productResult = await client.query(
      `SELECT id, name, stock
       FROM products
       WHERE id = $1
       FOR UPDATE`,
      [id]
    );

    if (productResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    const product = productResult.rows[0];
    const stockBefore = Number(product.stock);

    let stockAfter;

    if (action === "in") {
      stockAfter = stockBefore + parsedQuantity;
    } else {
      if (parsedQuantity > stockBefore) {
        await client.query("ROLLBACK");

        return res.status(400).json({
          success: false,
          message: `Insufficient stock. Available: ${stockBefore}, Required: ${parsedQuantity}.`,
        });
      }

      stockAfter = stockBefore - parsedQuantity;
    }

    // Update product stock
    const updateResult = await client.query(
      `UPDATE products
       SET stock = $1,
           updated_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [stockAfter, id]
    );

    // Record stock movement
    await client.query(
      `INSERT INTO stock_movements (
        product_id,
        product_name,
        movement_type,
        quantity,
        stock_before,
        stock_after,
        reference_type,
        note
      )
      VALUES ($1, $2, 'adjustment', $3, $4, $5, 'manual_adjustment', $6)`,
      [
        id,
        product.name,
        parsedQuantity,
        stockBefore,
        stockAfter,
        `Stock ${action === "in" ? "In" : "Out"}: ${note.trim()}`,
      ]
    );

    await client.query("COMMIT");

    return res.status(200).json({
      success: true,
      message: "Stock adjusted successfully.",
      product: updateResult.rows[0],
      adjustment: {
        action,
        quantity: parsedQuantity,
        stock_before: stockBefore,
        stock_after: stockAfter,
        note: note.trim(),
      },
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Adjust product stock error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to adjust product stock.",
    });
  } finally {
    client.release();
  }
};

// ==========================================
// GET INVENTORY OVERVIEW
// ==========================================

const getInventoryOverview = async (req, res) => {
  try {
    const summaryResult = await pool.query(`
      SELECT
        COUNT(*)::INTEGER AS total_products,
        COALESCE(SUM(stock), 0)::INTEGER AS total_stock,
        COUNT(*) FILTER (WHERE stock > 0 AND stock <= 5)::INTEGER AS low_stock,
        COUNT(*) FILTER (WHERE stock = 0)::INTEGER AS out_of_stock
      FROM products
      WHERE is_active = TRUE
    `);

    const productsResult = await pool.query(`
      SELECT
        id,
        name,
        category,
        stock,
        image_url,
        CASE
          WHEN stock = 0 THEN 'out_of_stock'
          WHEN stock <= 5 THEN 'low_stock'
          ELSE 'in_stock'
        END AS stock_status
      FROM products
      WHERE is_active = TRUE
      ORDER BY stock ASC, name ASC
    `);

    const movementsResult = await pool.query(`
      SELECT
        id,
        product_id,
        product_name,
        movement_type,
        quantity,
        stock_before,
        stock_after,
        reference_type,
        note,
        created_at
      FROM stock_movements
      ORDER BY created_at DESC
      LIMIT 10
    `);

    return res.status(200).json({
      success: true,
      summary: summaryResult.rows[0],
      products: productsResult.rows,
      recent_movements: movementsResult.rows,
    });
  } catch (error) {
    console.error("Get inventory overview error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch inventory overview.",
    });
  }
};

// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
  getProducts,
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  restoreProduct,
  adjustProductStock,
  getInventoryOverview,
};
