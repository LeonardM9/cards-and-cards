import express from "express";
import supabase from "../db.js";
import multer from "multer";

const router = express.Router();
const upload = multer(); // para recibir multipart/form-data en memoria

// Crear tarjeta (sin upload de imagen; imagen_url debe ser URL)
router.post("/", async (req, res) => {
  const { nombre, nivel_poder, tipo_id, ciudad_id, imagen_url } = req.body;
  const payload = { nombre, nivel_poder: Number(nivel_poder), tipo_id: tipo_id ? Number(tipo_id) : null, ciudad_id: ciudad_id ? Number(ciudad_id) : null, imagen_url };
  const { data, error } = await supabase.from("tarjeta").insert([payload]);
  if (error) return res.status(400).json({ error });
  res.status(201).json(data[0]);
});

// Obtener todas las tarjetas (incluyendo nombre de tipo y ciudad)
router.get("/", async (req, res) => {
  // usar select con foreign tables: tipo(nombre), ciudad(nombre)
  const { data, error } = await supabase
    .from("tarjeta")
    .select("id, nombre, nivel_poder, imagen_url, tipo:tipo_id ( id, nombre ), ciudad:ciudad_id ( id, nombre )")
    .order("id");
  if (error) return res.status(400).json({ error });
  res.json(data);
});

// Obtener tarjeta por id
router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { data, error } = await supabase
    .from("tarjeta")
    .select("id, nombre, nivel_poder, imagen_url, tipo:tipo_id ( id, nombre ), ciudad:ciudad_id ( id, nombre )")
    .eq("id", id)
    .maybeSingle();
  if (error) return res.status(400).json({ error });
  if (!data) return res.status(404).json({ message: "Tarjeta no encontrada" });
  res.json(data);
});

// Actualizar tarjeta
router.put("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { nombre, nivel_poder, tipo_id, ciudad_id, imagen_url } = req.body;
  const payload = {};
  if (nombre !== undefined) payload.nombre = nombre;
  if (nivel_poder !== undefined) payload.nivel_poder = Number(nivel_poder);
  if (tipo_id !== undefined) payload.tipo_id = tipo_id ? Number(tipo_id) : null;
  if (ciudad_id !== undefined) payload.ciudad_id = ciudad_id ? Number(ciudad_id) : null;
  if (imagen_url !== undefined) payload.imagen_url = imagen_url;

  const { data, error } = await supabase.from("tarjeta").update(payload).eq("id", id).returning("representation");
  if (error) return res.status(400).json({ error });
  res.json({ message: "Actualizado", data });
});

// Eliminar tarjeta
router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { error } = await supabase.from("tarjeta").delete().eq("id", id);
  if (error) return res.status(400).json({ error });
  res.json({ message: "Eliminado" });
});

/*
  OPCIONAL: endpoint para subir imagen al bucket de Supabase y guardar la URL en imagen_url:
  - recibe multipart/form-data con campo 'file' y 'tarjeta_id' (para asociar).
  - usa multer en memoria y supabase.storage.from(bucket).upload()
*/
router.post("/upload-image", upload.single("file"), async (req, res) => {
  try {
    const file = req.file; // buffer, originalname
    const tarjeta_id = Number(req.body.tarjeta_id);
    if (!file) return res.status(400).json({ message: "No se recibió archivo" });

    const bucket = process.env.BUCKET_NAME;
    if (!bucket) return res.status(500).json({ message: "BUCKET_NAME no configurado en .env" });

    const filePath = `${Date.now()}_${file.originalname}`;
    const { data: uploadData, error: uploadError } = await supabase.storage.from(bucket).upload(filePath, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

    if (uploadError) return res.status(500).json({ uploadError });

    // Obtener URL pública (si bucket es público) o signedUrl (si privado)
    // Aquí obtenemos URL pública:
    const { publicURL, error: urlError } = supabase.storage.from(bucket).getPublicUrl(filePath);
    if (urlError) {
      // Si bucket privado, devolver signed url:
      const { data: signedData, error: signedErr } = await supabase.storage.from(bucket).createSignedUrl(filePath, 60 * 60); // 1h
      if (signedErr) return res.status(500).json({ signedErr });
      // actualizar tarjeta con signedData.signedUrl
      const imagen_url = signedData.signedUrl;
      if (tarjeta_id) {
        await supabase.from("tarjeta").update({ imagen_url }).eq("id", tarjeta_id);
      }
      return res.json({ imagen_url });
    }

    const imagen_url = publicURL;
    if (tarjeta_id) {
      await supabase.from("tarjeta").update({ imagen_url }).eq("id", tarjeta_id);
    }
    res.json({ imagen_url });
  } catch (err) {
    console.error(err);
    res.status(500).json({ err: err.message });
  }
});

export default router;
