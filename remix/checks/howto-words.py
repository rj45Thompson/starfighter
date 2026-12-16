# the how-to is written the way a person talks: whole sentences, none of the compressed label-speak
import sys, re, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent)); from page import pages, ok, done
for tag, pg in pages(['phone'], play=False):
    t = pg.inner_text('#help')
    for bad in ('its mark', 'No world, no ship', 'Full bar:', 'Labs research, shipyards guard', 'keeps upgrades and home', 'spent on upgrades pay'):
        ok(bad not in t, f'no "{bad}"')
    for need, why in ((r'payments add up', 'you can pay over trips'), (r'[Ll]abs', 'labs'), (r'shipyards', 'shipyards'), (r'upgrade', 'a full bar is an upgrade'), (r'cargo', 'a wreck costs cargo'), (r'out\b', 'how you go out')):
        ok(re.search(need, t), f'still says {why}')
done()
