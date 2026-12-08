import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./styles/globals.css"
import App from "./App"
import NotFound from "./routes/NotFound"
import { warmUp } from "./lib/api"

warmUp()

const rootEl = document.getElementById("root")
if (!rootEl) throw new Error("root element #root not found")

createRoot(rootEl).render(
  <StrictMode>
    {window.location.pathname === "/" ? <App /> : <NotFound />}
  </StrictMode>,
)
