import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "StudyBuddy",
    short_name: "StudyBuddy",
    start_url: "/sl/login",
    scope: "/",
    display: "standalone",
    background_color: "#FAFBF8",
    theme_color: "#26734D",
    icons: [
      { src: "/icons/studybuddy-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/studybuddy-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
