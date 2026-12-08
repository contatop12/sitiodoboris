import { header, reveal, parallax, route, strip, mapFacade, waFloat, tracking, runScroll } from './modules/ui.ts';
import { lightbox, filters } from './modules/gallery.ts';
import { waForm } from './modules/form.ts';
import { captureAttribution } from './modules/attribution.ts';

captureAttribution();

header();
reveal();
parallax();
route();
strip();
lightbox();
filters();
waForm();
mapFacade();
waFloat();
tracking();
runScroll();
