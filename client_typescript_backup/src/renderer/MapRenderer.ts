/**
 * Google Maps 렌더링 관리자
 * 실제 지도 표시 및 PixiJS와의 연동을 담당
 */

import { CoordinateSystem, GeographicCoordinate, ICoordinateSystemConfig } from '../core/CoordinateSystem';

export interface IMapConfig {
    center: GeographicCoordinate;
    zoom: number;
    mapTypeId: google.maps.MapTypeId;
    disableDefaultUI: boolean;
    gestureHandling: 'cooperative' | 'greedy' | 'none' | 'auto';
    styles?: google.maps.MapTypeStyle[];
}

export interface IMapEvents {
    onMapReady: () => void;
    onBoundsChanged: (bounds: google.maps.LatLngBounds) => void;
    onZoomChanged: (zoomLevel: number) => void;
    onCenterChanged: (center: GeographicCoordinate) => void;
}

/**
 * Google Maps 렌더러
 * 지도 초기화, 스타일 적용, PixiJS 오버레이 관리
 */
export class MapRenderer {
    private map?: google.maps.Map;
    private mapContainer?: HTMLElement;
    private coordinateSystem: CoordinateSystem;
    private readonly config: IMapConfig;
    private readonly events: Partial<IMapEvents>;
    
    // 군사 작전 테마 지도 스타일
    private static readonly MILITARY_MAP_STYLE: google.maps.MapTypeStyle[] = [
        {
            "featureType": "all",
            "elementType": "all",
            "stylers": [
                { "saturation": -80 },
                { "lightness": -20 }
            ]
        },
        {
            "featureType": "landscape",
            "elementType": "all",
            "stylers": [
                { "color": "#2a2a2a" }
            ]
        },
        {
            "featureType": "water",
            "elementType": "all",
            "stylers": [
                { "color": "#1a1a3a" },
                { "lightness": -10 }
            ]
        },
        {
            "featureType": "road",
            "elementType": "geometry",
            "stylers": [
                { "color": "#3a3a3a" },
                { "lightness": -20 }
            ]
        },
        {
            "featureType": "road",
            "elementType": "labels.text.fill",
            "stylers": [
                { "color": "#8a8a8a" }
            ]
        },
        {
            "featureType": "administrative",
            "elementType": "labels.text.fill",
            "stylers": [
                { "color": "#b8860b" }
            ]
        },
        {
            "featureType": "poi",
            "elementType": "labels",
            "stylers": [
                { "visibility": "off" }
            ]
        },
        {
            "featureType": "transit",
            "elementType": "labels",
            "stylers": [
                { "visibility": "off" }
            ]
        }
    ];
    
    constructor(
        containerSelector: string,
        coordinateConfig?: Partial<ICoordinateSystemConfig>,
        mapConfig?: Partial<IMapConfig>,
        events?: Partial<IMapEvents>
    ) {
        this.mapContainer = document.querySelector(containerSelector) as HTMLElement;
        if (!this.mapContainer) {
            throw new Error(`지도 컨테이너를 찾을 수 없습니다: ${containerSelector}`);
        }
        
        this.coordinateSystem = new CoordinateSystem(coordinateConfig);
        
        // 기본 지도 설정
        const defaultCenter = this.coordinateSystem.getConfig().center;
        this.config = {
            center: defaultCenter,
            zoom: 15,
            mapTypeId: google.maps.MapTypeId.SATELLITE,
            disableDefaultUI: true,
            gestureHandling: 'cooperative',
            styles: MapRenderer.MILITARY_MAP_STYLE,
            ...mapConfig
        };
        
        this.events = events || {};
    }
    
    /**
     * Google Maps 초기화
     */
    async initialize(): Promise<void> {
        if (!window.google?.maps) {
            throw new Error('Google Maps API가 로드되지 않았습니다');
        }
        
        try {
            // 지도 생성
            this.map = new google.maps.Map(this.mapContainer!, {
                center: this.config.center,
                zoom: this.config.zoom,
                mapTypeId: this.config.mapTypeId,
                disableDefaultUI: this.config.disableDefaultUI,
                gestureHandling: this.config.gestureHandling,
                styles: this.config.styles,
                // 게임에 특화된 설정
                scrollwheel: true,
                zoomControl: false,
                mapTypeControl: false,
                streetViewControl: false,
                fullscreenControl: false
            });
            
            // 지도 이벤트 리스너 등록
            this.setupEventListeners();
            
            // 좌표 시스템과 동기화
            this.coordinateSystem.setCenter(this.config.center);
            this.coordinateSystem.setZoomLevel(this.config.zoom);
            
            console.log('Google Maps 초기화 완료');
            this.events.onMapReady?.();
            
        } catch (error) {
            console.error('Google Maps 초기화 실패:', error);
            throw error;
        }
    }
    
    /**
     * 지도 이벤트 리스너 설정
     */
    private setupEventListeners(): void {
        if (!this.map) return;
        
        // 경계 변경 이벤트
        this.map.addListener('bounds_changed', () => {
            const bounds = this.map!.getBounds();
            if (bounds) {
                this.events.onBoundsChanged?.(bounds);
            }
        });
        
        // 줌 변경 이벤트
        this.map.addListener('zoom_changed', () => {
            const zoom = this.map!.getZoom();
            if (zoom !== undefined) {
                this.coordinateSystem.setZoomLevel(zoom);
                this.events.onZoomChanged?.(zoom);
            }
        });
        
        // 중심점 변경 이벤트
        this.map.addListener('center_changed', () => {
            const center = this.map!.getCenter();
            if (center) {
                const geoCenter = {
                    lat: center.lat(),
                    lng: center.lng()
                };
                this.coordinateSystem.setCenter(geoCenter);
                this.events.onCenterChanged?.(geoCenter);
            }
        });
    }
    
    /**
     * PixiJS 캔버스를 지도 오버레이로 설정
     */
    setupPixiOverlay(pixiCanvas: HTMLCanvasElement): void {
        if (!this.mapContainer) {
            throw new Error('지도 컨테이너가 없습니다');
        }
        
        // 캔버스를 지도 위에 오버레이로 설정
        pixiCanvas.style.position = 'absolute';
        pixiCanvas.style.top = '0';
        pixiCanvas.style.left = '0';
        pixiCanvas.style.pointerEvents = 'none'; // 지도 인터랙션 허용
        pixiCanvas.style.zIndex = '10'; // 지도 위에 표시
        
        this.mapContainer.appendChild(pixiCanvas);
        
        console.log('PixiJS 오버레이 설정 완료');
    }
    
    /**
     * 지도 스타일 변경
     */
    setMapStyle(styles: google.maps.MapTypeStyle[]): void {
        this.map?.setOptions({ styles });
    }
    
    /**
     * 지도 타입 변경
     */
    setMapType(mapTypeId: google.maps.MapTypeId): void {
        this.map?.setOptions({ mapTypeId });
    }
    
    /**
     * 지도 중심점과 줌 레벨 설정
     */
    setCenterAndZoom(center: GeographicCoordinate, zoom: number): void {
        this.map?.setCenter(center);
        this.map?.setZoom(zoom);
    }
    
    /**
     * 지도 범위로 이동
     */
    fitBounds(bounds: google.maps.LatLngBounds): void {
        this.map?.fitBounds(bounds);
    }
    
    /**
     * 현재 지도 중심점 반환
     */
    getCenter(): GeographicCoordinate | null {
        const center = this.map?.getCenter();
        return center ? { lat: center.lat(), lng: center.lng() } : null;
    }
    
    /**
     * 현재 줌 레벨 반환
     */
    getZoom(): number {
        return this.map?.getZoom() || 15;
    }
    
    /**
     * 현재 지도 경계 반환
     */
    getBounds(): google.maps.LatLngBounds | null {
        return this.map?.getBounds() || null;
    }
    
    /**
     * 좌표 시스템 반환
     */
    getCoordinateSystem(): CoordinateSystem {
        return this.coordinateSystem;
    }
    
    /**
     * Google Maps 인스턴스 반환
     */
    getGoogleMap(): google.maps.Map | undefined {
        return this.map;
    }
    
    /**
     * 지도 컨테이너 크기 조정
     */
    resize(width: number, height: number): void {
        if (this.mapContainer) {
            this.mapContainer.style.width = `${width}px`;
            this.mapContainer.style.height = `${height}px`;
            
            // Google Maps에 크기 변경 알림
            if (this.map) {
                google.maps.event.trigger(this.map, 'resize');
            }
        }
    }
    
    /**
     * 리소스 정리
     */
    destroy(): void {
        if (this.map) {
            google.maps.event.clearInstanceListeners(this.map);
        }
        this.map = undefined;
        console.log('MapRenderer 정리 완료');
    }
}