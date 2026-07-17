const express = require("express");
const fileUpload = require("express-fileupload");
const pdfParse = require("pdf-parse");
const { exec } = require("child_process");

const exportExcel = require("./utils/generate-excels");
const getPoints = require("./utils/rkbm-points");
const { sortRKBM } = require("./utils");

const app = express();
const port = 5000;

app.use("/", express.static("public"));
app.use(fileUpload());

app.get("/download", function (req, res) {
  res.download("./output/rkbm.xlsx");
});

app.post("/extract", (req, res) => {
  // Check if files were uploaded at all
  if (!req.files || Object.keys(req.files).length === 0) {
    return res.status(400).send("No files were uploaded.");
  }

  // Check if the specific 'pdfFile' exists
  if (!req.files.pdfFile) {
    return res.status(400).send("The pdfFile field is missing.");
  }

  const rkbms = [];
  const rkbmPdf = req.files.pdfFile;

  // Collects RKBM
  for (let i = 0; i < rkbmPdf.length; i++) {
    pdfParse(rkbmPdf[i])
      .then((parsedPdf) => getPoints(parsedPdf, rkbmPdf[i]))
      .then((rkbmResult) => {
        console.log("RKBM Data: " + JSON.stringify(rkbmResult));
        rkbms.push(rkbmResult);
      })
      .catch((error) => {
        console.error("PDF processing error file: " + rkbmPdf[i].name);
      });
  }

  // Generating Excel
  setTimeout(() => {
    const sortedRKBM = sortRKBM(rkbms);
    try {
      exportExcel(sortedRKBM);
      res.json({
        success: true,
        message: "Data received",
      });
    } catch (e) {
      return e;
    }
  }, 1000);
});

// Listen
app.listen(port);
console.log(`Listening on port: http://localhost:${port}`);

// exec(`start http://localhost:${port}`, (err) => {
//   if (err) {
//     console.error("Failed to open browser:", err);
//   }
// });
