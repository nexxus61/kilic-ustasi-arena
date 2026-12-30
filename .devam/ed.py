def edit(p,pairs):
    t=open(p).read()
    for a,b in pairs:
        n=1
        if isinstance(a,tuple): a,n=a
        assert t.count(a)==n,(p,t.count(a),a[:120]); t=t.replace(a,b)
    open(p,'w').write(t)
