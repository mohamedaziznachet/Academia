import { authService } from "../services/auth.service.js";

export async function login(req, res) {
  try {
    const { email, password } = req.body;
    const result = await authService.login(email, password);
    return res.status(200).json(result);
  } catch (err) {
    const status = err.status || 500;
    return res.status(status).json({
      error: err.message || "Erreur interne d'authentification",
    });
  }
}

export async function signup(req, res) {
  try {
    const result = await authService.signupStudent(req.body);
    return res.status(201).json(result);
  } catch (err) {
    const status = err.status || 400;
    return res.status(status).json({
      error: err.message || "Erreur lors de l'inscription",
    });
  }
}
