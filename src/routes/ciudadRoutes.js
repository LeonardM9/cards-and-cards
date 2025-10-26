import express from "express";
import supabase from "../db.js";

const router = express.Router();

// Crear ciudad
router.post("/", async (req, res) => {
  const { nombre } = req.body;
  const { data, error } = await supabase.from("ciudad").insert([{ nombre }]);
  if (error) return res.status(400).json({ error });
  res.status(201).json(data[0]);
});

// Listar ciudades
router.get("/", async (req, res) => {
  const { data, error } = await supabase.from("ciudad").select("*").order("id");
  if (error) return res.status(400).json({ error });
  res.json(data);
});

// Obtener ciudad por id
router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { data, error } = await supabase.from("ciudad").select("*").eq("id", id).maybeSingle();
  if (error) return res.status(400).json({ error });
  if (!data) return res.status(404).json({ message: "Ciudad no encontrada" });
  res.json(data);
});

// Actualizar ciudad
router.put("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { nombre } = req.body;
  const { data, error } = await supabase.from("ciudad").update({ nombre }).eq("id", id).returning("representation");
  if (error) return res.status(400).json({ error });
  res.json({ message: "Actualizado", data });
});

// Eliminar ciudad
router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { error } = await supabase.from("ciudad").delete().eq("id", id);
  if (error) return res.status(400).json({ error });
  res.json({ message: "Eliminado" });
});

export default router;
