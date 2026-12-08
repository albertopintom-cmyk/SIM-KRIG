import type { Point, PolygonMethod } from "@/lib/geometry/polygonTypes";

// Historical domain type retained with the suspended workspace; not an active SIM-KRIG module.
export interface InfluencePolygon {
  id: string;
  method: PolygonMethod;
  vertices: Point[];
  drillholeIds: string[];
}
