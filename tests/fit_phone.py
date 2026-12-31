"""Exercise Fit my room in the existing three-engine phone matrix."""


def check_fit(page, url):
    tap = page.tap
    drawer = page.locator('#drawer')

    def edit():
        tap('#more')
        drawer.get_by_role('button', name='Fit my room', exact=True).tap()

    def link():
        page.locator('#editor').get_by_text('Share this view', exact=True).tap()
        result = page.input_value('#drawer input')
        tap('#dismiss')
        return result

    def apply():
        drawer.get_by_text('Use this room', exact=True).tap()
        page.wait_for_selector('#roomPlan')
        page.wait_for_selector('#busy', state='hidden')
        assert not page.is_visible('#problem')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')

    edit()
    page.fill('#fit0','0')
    drawer.get_by_text('Use this room', exact=True).tap()
    assert page.get_attribute('#fit0','aria-invalid') == 'true'
    page.fill('#fit0','2.65')
    assert '0.11 m more width' in drawer.inner_text()
    drawer.get_by_text('Try the smaller',exact=False).tap()
    assert '0.035 m' in drawer.inner_text()
    units = page.locator('#fitRoom select').nth(0)
    units.select_option('ft')
    page.fill('#fit1','14')
    page.fill('#fit2','9')
    page.locator('#fitRoom select').nth(1).select_option('1')
    apply()
    assert 'Right · west' in page.inner_text('#roomPlan')
    assert '0.115 ft' in page.inner_text('#roomPlan')
    assert page.locator('#roomPlan svg line').count()>=4
    shared = link()
    assert '#cedar2:' in shared and ',2650,4267,2743,1,1,0:' in shared
    page.reload()
    page.wait_for_selector('#roomPlan')
    page.wait_for_selector('#busy',state='hidden')
    assert link()==shared
    edit()
    assert units.input_value()=='ft'
    assert page.input_value('#fit1')=='14'
    assert page.input_value('#fit2')=='9'
    drawer.get_by_text('Return to Cedar House',exact=True).tap()
    page.wait_for_selector('#busy',state='hidden')
    assert not page.locator('#roomPlan').count()
    page.goto(shared.replace('2650,','2651,'))
    assert not page.locator('#roomPlan').count()
    page.goto(shared)
    page.wait_for_selector('#roomPlan')
    page.wait_for_selector('#busy',state='hidden')
    assert link()==shared
    tap('#goWalk')
    tap('#furnish')
    assert 'Window sofa' in page.inner_text('#options')
    tap('#options button:last-child')
    assert 'Each sofa end' not in page.inner_text('#roomPlan')
    tap('#backEdit')
    assert 'Each sofa end' in page.inner_text('#roomPlan')
    page.goto(url+'#cedar1:1,13,1,0,1.54,1.45,2.21,-23,-8,0,0,0,0,0,0:17r74jy')
    page.wait_for_selector('#roomPlan',state='detached')
    page.wait_for_selector('#busy',state='hidden')
    assert 'cedar1:' in link()
    print('Fit, limits, sofa, units, persistence, undo and both link formats passed')
