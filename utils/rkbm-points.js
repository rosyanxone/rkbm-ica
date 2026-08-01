const { formatDate } = require("./index");

function getPoints(parsedPdf, rkbmPdf) {
  const pdfSplit = parsedPdf.text.split(" ");
  // console.dir(pdfSplit, { maxArrayLength: null });
  // console.log(parsedPdf);
  // console.log(pdfSplit);
  // console.log(rkbmPdf.name);

  // Perusahaan RKBM
  const companyRKBM = rkbmPdf.name.split(" ")[1].replace(/[()]/g, "");

  // Rencana RKBM
  const planRKBM = rkbmPdf.name.split(" ")[0] == "RKBM-B" ? "Bongkar" : "Muat";

  // Tanggal RKBM
  const tglRKBM = rkbmDate(pdfSplit);

  // Nama Kapal RKBM
  const kapalRKBM = rkbmShip(pdfSplit);

  // Nomor RKBM
  let nomorRKBM = pdfSplit[0]
    .split(" ")[0]
    .split("Kepada\n")[0]
    .split("Nomor:")[1];

  if (nomorRKBM == undefined) {
    nomorRKBM =
      pdfSplit[1].replace("\n", "").replace("\n", "") +
      pdfSplit[2].replace("Kepala", "");
  }

  // Agen Kapal RKBM
  const agentRKBM = rkbmAgent(pdfSplit);

  // Muatan RKBM
  const { loadBongkar, loadMuat } = rkbmLoads(pdfSplit, planRKBM);

  // Barang RKBM
  const { itemBongkar, itemMuat } = rkbmItem(pdfSplit, planRKBM);

  // Klasifikasi RKBM
  const classificationRKBM = rkbmClassification(pdfSplit);

  return {
    date: tglRKBM,
    company: companyRKBM,
    no: nomorRKBM,
    ship: kapalRKBM,
    agent: agentRKBM,
    amountBongkar: loadBongkar,
    amountMuat: loadMuat,
    itemBongkar,
    itemMuat,
    classification: classificationRKBM,
  };
}

function rkbmDate(pdfSplit) {
  let point6 = [];

  let point6From = pdfSplit.indexOf(
    pdfSplit.filter((str) => str.includes("KEPELABUHANAN\n"))[0],
  );
  let point6To = pdfSplit.indexOf(
    pdfSplit.filter((str) => str.includes("Muat\nPT."))[0],
  );

  for (let n = point6From; n <= point6To - 2; n++) {
    point6.push(pdfSplit[n]);
  }

  // Case 2
  if (point6.length == 0) {
    point6From = pdfSplit.length - 3;
    point6To = pdfSplit.length - 1;

    point6 = mergeArray(point6From, point6To, pdfSplit);
    point6[0] = point6[0].match(/\d+/g); // Mencari angka dalam string

    return formatDate(point6.join(" "));
  }

  let date = point6
    .join(" ")
    .replace("KEPELABUHANAN\nSAMARINDA\nSAMARINDA, ", "")
    .replace("\nPerusahaan", "");
  let result = formatDate(date);

  // case 3
  if (typeof result == undefined || result.includes("undefined")) {
    console.log("b");
    point6 = [];

    let point6b = pdfSplit.indexOf(
      pdfSplit.filter((str) => str.includes("2026\nPerusahaan"))[0],
    );

    point6.push(pdfSplit[point6b - 2]);
    point6.push(pdfSplit[point6b - 1]);
    point6.push(pdfSplit[point6b]);
    date = `${point6[0]} ${point6[1]} ${point6[2].split("\n")[0]}`;

    result = formatDate(date);
  }

  // TANGGAL RESULT
  return result;
}

function rkbmShip(pdfSplit) {
  let point1 = [];

  // try check ship
  let point1From = pdfSplit.indexOf(
    pdfSplit.filter((str) => str.includes("Kapal:"))[0],
  );
  let point1To = pdfSplit.indexOf(
    pdfSplit.filter((str) => str.includes("2.DWT"))[0],
  );

  // if ship not found
  if (point1From == -1 || point1To == -1) {
    point1From = pdfSplit.indexOf(
      pdfSplit.filter((str) => str.includes("Kapal\n:"))[0],
    );
    point1To = pdfSplit.indexOf(
      pdfSplit.filter((str) => str.includes("\n2\nDWT"))[0],
    );

    // join strings in array case 2
    point1 = mergeArray(point1From, point1To, pdfSplit);

    // NAMA KAPAL RESULT case 2
    return point1
      .join(" ")
      .replace("Kapal\n:", "")
      .replace("\n2\nDWT", "")
      .replace(/-/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  // join strings in array case 1
  point1 = mergeArray(point1From, point1To, pdfSplit);

  // NAMA KAPAL RESULT case 1
  return point1
    .join(" ")
    .replace("Kapal:", "")
    .replace("\n2.DWT", "")
    .replace(/-/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function rkbmAgent(pdfSplit) {
  let point4 = [];

  let point4From = pdfSplit.indexOf(
    pdfSplit.filter((str) => str.includes("Laut/Agen:"))[0],
  );
  let point4To = pdfSplit.indexOf(
    pdfSplit.filter((str) => str.includes("5.Tiba"))[0],
  );

  point4 = mergeArray(point4From, point4To, pdfSplit);

  // Case 2
  if (point4[0] == undefined) {
    point4From = pdfSplit.indexOf(
      pdfSplit.filter((str) => str.includes("Agen\n:"))[0],
    );
    point4To = pdfSplit.indexOf(
      pdfSplit.filter((str) => str.includes("\n5"))[0],
    );

    point4 = mergeArray(point4From, point4To, pdfSplit);

    return point4.join(" ").replace("Agen\n:", "").replace("\n5", "");
  }

  // AGEN RESULT
  return point4.join(" ").replace("Laut/Agen:", "").replace("\n5.Tiba", "");
}

function rkbmLoads(pdfSplit, planRKBM) {
  const point5 = [];

  // Case 1
  let point5From = pdfSplit.indexOf(
    pdfSplit.filter((str) => str.includes("10.Rencana"))[0],
  );
  let point5To = pdfSplit.indexOf(
    pdfSplit.filter((str) => str.includes("11."))[0],
  );

  if (point5From != -1 || point5To != -1) {
    for (let k = point5From; k <= point5To; k++) {
      if (pdfSplit[k].includes("/") && pdfSplit[k + 2].includes("/")) {
        point5.push(pdfSplit[k + 1]);
      }
    }
  }

  // Case 2
  if (!point5.length > 0) {
    point5From = pdfSplit.indexOf(
      pdfSplit.filter((str) => str.includes("9.Rencana"))[0],
    );
    point5To = pdfSplit.indexOf(
      pdfSplit.filter((str) => str.includes("10.Rencana"))[0],
    );

    if (point5From != -1 || point5To != -1) {
      for (let l = point5From; l <= point5To; l++) {
        if (pdfSplit[l].includes("/") && pdfSplit[l + 2].includes("/")) {
          point5.push(pdfSplit[l + 1]);
        }
      }
    }
  }

  // Case 3
  if (!point5.length > 0) {
    point5From = pdfSplit.indexOf(
      pdfSplit.filter((str) => str.includes("MT\n"))[0],
    );
    for (let m = point5From - 1; m <= point5From - 1; m++) {
      point5.push(pdfSplit[m].replace(/[^0-9,]/g, ""));
    }
  }

  let muatanRKBM = null;
  if (point5[0] === "1") {
    point5From = pdfSplit.indexOf(
      pdfSplit.filter((str) => str.includes("10.Rencana"))[0],
    );

    const matches = pdfSplit[point5From].replace(/,/g, "").match(/\d+/);

    muatanRKBM = matches ? matches[0] : "";
  } else if (point5[0].includes("Jumlah")) {
    muatanRKBM = point5[1].replace(",", "");
  } else {
    muatanRKBM = point5.join(" ");
  }

  let loadBongkar = null;
  let loadMuat = null;

  switch (planRKBM) {
    case "Bongkar":
      loadBongkar = muatanRKBM;
      break;
    case "Muat":
      loadMuat = muatanRKBM;
      break;
  }

  // MUATAN RESULT
  return { loadBongkar, loadMuat };
}

function rkbmItem(pdfSplit, planRKBM) {
  let point7From = pdfSplit.indexOf(
    pdfSplit.filter((str) => str.includes("KeringBATU"))[0],
  );

  const result = () => {
    if (point7From != -1) {
      if (
        pdfSplit[point7From].includes("BATUBARA") ||
        pdfSplit[point7From + 1].includes("BARA")
      ) {
        return "BATU BARA";
      } else if (pdfSplit[point7From + 1].includes("PONDASI")) {
        return "BATU PONDASI";
      }
    } else {
      const point7FromAlt = pdfSplit.indexOf(
        pdfSplit.filter((str) => str.includes("Cair"))[0],
      );

      if (pdfSplit[point7FromAlt]) {
        if (pdfSplit[point7FromAlt].includes("CPKO")) {
          return "CPKO";
        } else if (pdfSplit[point7FromAlt].includes("CPO")) {
          return "CPO";
        } else if (
          pdfSplit[point7FromAlt].includes("CRUDE") &&
          pdfSplit[point7FromAlt + 1].includes("PALM") &&
          pdfSplit[point7FromAlt + 2].includes("KERNEL")
        ) {
          return "CPKO";
        }
      } else {
        point7From = pdfSplit.indexOf(
          pdfSplit.filter((str) => str.includes("BATUBARA"))[0],
        );

        if (point7From != -1) {
          return "BATU BARA";
        }

        return "";
      }
    }
  };

  let itemBongkar = null;
  let itemMuat = null;

  switch (planRKBM) {
    case "Bongkar":
      itemBongkar = result();
      break;
    case "Muat":
      itemMuat = result();
      break;
  }

  return { itemBongkar, itemMuat };
}

function rkbmClassification(pdfSplit) {
  let point8 = pdfSplit.indexOf(
    pdfSplit.filter((str) => str.includes("Curah"))[0],
  );
  let result = pdfSplit[point8 + 1].includes("Kering")
    ? "Curah Kering"
    : "Curah Cair";

  // Case 2
  if (point8 == -1) {
    point8 = pdfSplit.indexOf(
      pdfSplit.filter((str) => str.includes("CURAH"))[0],
    );
    result = pdfSplit[point8 + 1].includes("KERING")
      ? "Curah Kering"
      : "Curah Cair";
  }

  return result;
}

function mergeArray(from, to, pdfSplit) {
  const mergedArray = [];

  for (let i = from; i <= to; i++) {
    mergedArray.push(pdfSplit[i]);
  }

  return mergedArray;
}

module.exports = getPoints;
