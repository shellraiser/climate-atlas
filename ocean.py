"""Build the optional ocean seed mask from Natural Earth 1:10m ocean.
python ocean.py ne_10m_ocean.zip   (Pillow and pyshp)
"""
import gzip, struct, sys
import shapefile
from PIL import Image, ImageDraw

geometry = shapefile.Reader(sys.argv[1]).shape(0).__geo_interface__
polygons = geometry["coordinates"]
if geometry["type"] == "Polygon":
    polygons = [polygons]

# Largest first so islands with ocean holes can be painted back in.
def bounds(poly):
    x, y = zip(*poly[0])
    return (max(x)-min(x))*(max(y)-min(y))

polygons = sorted(polygons, key=bounds, reverse=True)
bands = []
for north in range(90, -90, -10):
    image = Image.new("1", (43200,1200))
    draw = ImageDraw.Draw(image)
    for poly in polygons:
        for i, ring in enumerate(poly):
            ys = [p[1] for p in ring]
            if min(ys) > north or max(ys) < north - 10:
                continue
            draw.polygon([(int((x+180)*120),int((north-y)*120)) for x,y in ring],fill=int(i==0))
    bands.append(gzip.compress(image.tobytes(), compresslevel=5, mtime=0))

with open("public/ocean.bin","wb") as output:
    output.write(struct.pack("<18I", *map(len,bands)))
    output.writelines(bands)
