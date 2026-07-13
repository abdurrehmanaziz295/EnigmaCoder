import JSZip from "jszip";

/**
 * Downloads files as a ZIP archive
 * @param files Object with file paths as keys and content as values
 * @param projectName Name of the project (used for ZIP file name)
 */
export async function downloadFilesAsZip(
  files: Record<string, string>,
  projectName: string = "project"
) {
  const zip = new JSZip();

  // Add each file to the ZIP
  Object.entries(files).forEach(([filePath, content]) => {
    zip.file(filePath, content);
  });

  // Generate the ZIP file
  const blob = await zip.generateAsync({ type: "blob" });

  // Create a temporary download link
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${projectName}-${new Date().toISOString().split("T")[0]}.zip`;

  // Trigger the download
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Clean up the URL
  URL.revokeObjectURL(url);
}
