import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import Observability from "./Observability";

const Root = window.location.pathname.startsWith("/observability") ? Observability : App;
ReactDOM.createRoot(document.getElementById("root")!).render(<React.StrictMode><Root /></React.StrictMode>);
