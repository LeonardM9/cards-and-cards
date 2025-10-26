import express from "express";
import dotenv from "dotenv";
import tipoRoutes from "./routes/tipoRoutes.js";
import ciudadRoutes from "./routes/ciudadRoutes.js";
import tarjetaRoutes from "./routes/tarjetaRoutes.js";
import cors from "cors";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Rutas
app.use("/tipos", tipoRoutes);
app.use("/ciudades", ciudadRoutes);
app.use("/tarjetas", tarjetaRoutes);

// Ruta raíz
app.get("/", (req, res) => res.send("API Cards & Cards (Supabase) funcionando 🚀"));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor corriendo en http://localhost:${PORT}`));
