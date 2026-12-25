import { useEffect } from "react";

/** Sets the tab title and meta description while a public page is open. */
export const usePageMetadata = (title, description) => {
  useEffect(() => {
    const previousTitle = document.title;
    let descriptionTag = document.querySelector('meta[name="description"]');
    const previousDescription = descriptionTag?.getAttribute("content");

    if (!descriptionTag) {
      descriptionTag = document.createElement("meta");
      descriptionTag.setAttribute("name", "description");
      document.head.appendChild(descriptionTag);
    }

    document.title = title;
    descriptionTag.setAttribute("content", description);

    return () => {
      document.title = previousTitle;
      if (previousDescription) {
        descriptionTag.setAttribute("content", previousDescription);
      }
    };
  }, [description, title]);
};
