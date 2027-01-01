# Pasa las escenas reveladas a img/menu: foto a 1920, luces y mapa a la mitad. python exporta.py carpeta
import sys, cv2, os; O = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../img/menu/'); os.makedirs(O, exist_ok=True)
for n in ('desierto', 'bosque'):
    for s, d, q in (('_base', '', 90), ('_luces', '-luces', 82), ('_mapa', '-mapa', 88)):
        i = cv2.imread(f'{sys.argv[1]}/{n}{s}.png')
        if i is None: continue
        i = i if not d else cv2.resize(i, (960, 540), interpolation=cv2.INTER_AREA)
        if d == '-mapa': i[..., 1] = cv2.GaussianBlur(i[..., 1], (0, 0), 5 if n == 'desierto' else 9) # la cercanía, suave: así el paralaje no rompe lo fino
        cv2.imwrite(O + n + d + '.webp', i, [cv2.IMWRITE_WEBP_QUALITY, q]); print(n + d, i.shape, os.path.getsize(O + n + d + '.webp') // 1024, 'kB')
# Las tres salas de la comisaría y el mapa de qué hay en cada punto
for u in ('swat', 'gsg9', 'geo'):
    i = cv2.imread(f'{sys.argv[1]}/c_{u}.png')
    if i is not None: cv2.imwrite(O + f'sala-{u}.webp', i, [cv2.IMWRITE_WEBP_QUALITY, 88]); print('sala-' + u, i.shape, os.path.getsize(O + f'sala-{u}.webp') // 1024, 'kB')
i = cv2.imread(f'{sys.argv[1]}/c_swat_zonas.png', 0)
if i is not None: cv2.imwrite(O + 'sala-zonas.webp', i, [cv2.IMWRITE_WEBP_QUALITY, 101])
