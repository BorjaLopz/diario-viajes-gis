import { Fill, RegularShape, Stroke, Style } from "ol/style";
import type { Place } from "../types/place";
import CircleStyle from "ol/style/Circle";

const ACCENT_COLOR = "#e4572e";
const BORDER_COLOR = "#ffffff";
const SELECTED_BORDER_COLOR = "#1f2933";
const SELECTED_SCALE = 1.4;

export function pinStyleFor(place: Place, isSelected: boolean): Style {
	const scale = isSelected ? SELECTED_SCALE : 1;
	const border = new Stroke({
		color: isSelected ? SELECTED_BORDER_COLOR : BORDER_COLOR,
		width: isSelected ? 3 : 2,
	});

	const zIndex = isSelected ? 1 : 0;

	if (place.favorite) {
		return new Style({
			image: new RegularShape({
				points: 5,
				radius: 11 * scale,
				radius2: 5 * scale,
				fill: new Fill({ color: ACCENT_COLOR }),
				stroke: border,
			}),
			zIndex,
		});
	}

	if (place.wishlist) {
		return new Style({
			image: new CircleStyle({
				radius: 6 * scale,
				fill: new Fill({ color: BORDER_COLOR }),
				stroke: new Stroke({
					color: isSelected ? SELECTED_BORDER_COLOR : ACCENT_COLOR,
					width: 3,
				}),
			}),
			zIndex,
		});
	}

	return new Style({
		image: new CircleStyle({
			radius: 7 * scale,
			fill: new Fill({ color: ACCENT_COLOR }),
			stroke: border,
		}),
		zIndex,
	});
}

export const DRAFT_PIN_STYLE = new Style({
	image: new CircleStyle({
		radius: 9,
		fill: new Fill({ color: "rgba(228, 87, 46, 0.35)" }),
		stroke: new Stroke({
			color: ACCENT_COLOR,
			width: 2,
			lineDash: [4, 3],
		}),
	}),
});
