"use client";

import { NewtonsCradle } from "@/components/shared/newtons-cradle";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import { useTheme } from "@/components/theme-provider";
import {
  CircleCheckIcon,
  InfoIcon,
  TriangleAlertIcon,
  OctagonXIcon,
} from "lucide-react";
import "./sonner.css";

/**
 * Avisos de la app. Sonner pone la física (apilar, deslizar para cerrar,
 * pausar al pasar el mouse); el material es el de la casa (`sonner.css`):
 * cristal como el diálogo, ícono en un chip del color del tipo y la acción
 * en píldora. Sin estilos de Sonner (`unstyled`) para que no quede nada del
 * aviso genérico.
 */
const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group pc-toaster"
      gap={10}
      offset={20}
      mobileOffset={{ bottom: "calc(env(safe-area-inset-bottom) + 92px)" }}
      icons={{
        success: <CircleCheckIcon size={17} strokeWidth={2} />,
        info: <InfoIcon size={17} strokeWidth={2} />,
        warning: <TriangleAlertIcon size={17} strokeWidth={2} />,
        error: <OctagonXIcon size={17} strokeWidth={2} />,
        loading: <NewtonsCradle size={22} />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast: "pc-toast",
          content: "pc-toast-content",
          title: "pc-toast-title",
          description: "pc-toast-desc",
          icon: "pc-toast-icon",
          actionButton: "pc-toast-action",
          cancelButton: "pc-toast-cancel",
          closeButton: "pc-toast-close",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
