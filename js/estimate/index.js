// שולחן העבודה: ההצעה הראשונית בארבעה שלבים. כאן רק החיווט בין החלקים:
// products (שלב 1) → fields + photo + measure (שלב 2) → steps/photos (שלב 3) → submit (שלב 4). ar: התמונה בחדר דרך הטלפון.
import { $ } from "../util.js?v=9820dd4";
import { state, resetState } from "./state.js?v=9820dd4";
import { loadProducts, renderPicks } from "./products.js?v=9820dd4";
import { renderFields, bindFields } from "./fields.js?v=9820dd4";
import { initMeasure, resetMeasure } from "./measure.js?v=9820dd4";
import { showProduct, updateDims } from "./photo.js?v=9820dd4";
import { goStep, initStepNav, initPhotos } from "./steps.js?v=9820dd4";
import { initAR } from "./ar.js?v=9820dd4";
import { initSubmit } from "./submit.js?v=9820dd4";

/** כל שינוי בקלטים: קווי המידה על התמונה. */
function onInputsChanged() { updateDims(); }

/** בחירת מוצר: שדות, תמונה, ואפשר להמשיך. */
function onProductPicked(p) {
  $("[data-step='1'] [data-next]").disabled = false;
  renderFields();
  showProduct(p);
}

export async function initEstimate() {
  if (!$("#estForm")) return;
  bindFields(onInputsChanged);
  initStepNav();
  initPhotos();
  initMeasure();
  initAR();
  initSubmit();
  $("#restart").addEventListener("click", () => { $("#estForm").reset(); resetState(); resetMeasure(); $("#thumbs").innerHTML = ""; $("#inspoThumbs").innerHTML = ""; goStep(1); });
  state.products = await loadProducts();
  renderPicks(onProductPicked);
  // הגעה מכפתור "הערכה ראשונית בדקה" בעמוד מכירה (./?est=<slug>#bench): הדפדפן כבר גולל לשולחן העבודה, וכאן המוצר נבחר
  const m = /[?&]est=([a-z_]+)/.exec(location.search);
  const b = m && $(`.pick[data-slug='${m[1]}']`);
  if (b) b.click();
}
