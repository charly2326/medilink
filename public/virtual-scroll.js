// Virtual Scrolling para listas infinitas sin lag
class VirtualScroller {
    constructor(container, items, itemHeight, renderItem) {
        this.container = container;
        this.items = items;
        this.itemHeight = itemHeight;
        this.renderItem = renderItem;
        this.visibleItems = Math.ceil(container.clientHeight / itemHeight) + 2;
        this.scrollTop = 0;
        
        container.style.overflowY = 'auto';
        container.style.position = 'relative';
        
        container.addEventListener('scroll', () => this.onScroll());
        this.render();
    }
    
    onScroll() {
        this.scrollTop = this.container.scrollTop;
        requestAnimationFrame(() => this.render());
    }
    
    render() {
        const start = Math.floor(this.scrollTop / this.itemHeight);
        const end = Math.min(start + this.visibleItems, this.items.length);
        
        this.container.innerHTML = '';
        this.container.style.height = this.items.length * this.itemHeight + 'px';
        
        for (let i = start; i < end; i++) {
            const item = this.renderItem(this.items[i], i);
            item.style.position = 'absolute';
            item.style.top = i * this.itemHeight + 'px';
            item.style.width = '100%';
            this.container.appendChild(item);
        }
    }
}
