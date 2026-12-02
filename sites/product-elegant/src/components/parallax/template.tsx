import './style.css';

import TextShimmer from '@/components/text-shimmer';

type ParallaxProps = {
    id?: string;
    /**
     *  @control image  
     *  @label  Select background image
     * @help The image will be used as the background for the parallax effect. It is recommended to use a high-resolution image for best results.
     * 
     * */
    image?: string;
    imageAlt?: string;
    eyebrow?: string;
    title?: string;
    /** @control html  */
    body?: string;
    figure?: string;
    textShow?: boolean;
    /** @control color */
    bgColor?: string;
    /**
     * @control range min=0 max=1 step=0.01
     */
    imageOpacity?: number;
};

export function Template({
    id = '',
    image = '',
    imageAlt = '',
    eyebrow = '',
    title = 'Title Here',
    body = '',
    figure = '',
    textShow = true,
    bgColor = '',
    imageOpacity = 1,
}: ParallaxProps) {
    return (
        <section id={id || undefined} className="mkl-parallax" style={{background: bgColor ?? 'transparent' }}>
            <div className="mkl-parallax__frame">
                {image ? (
                    <img
                        className="mkl-parallax__media"
                        style={{opacity: imageOpacity ?? 1 }}
                        data-parallax="1.2"
                        src={image}
                        alt={imageAlt}
                    />
                ) : null}
                <div className="mkl-parallax__scrim" aria-hidden="true"></div>
            </div>

            {textShow ? <>
                <div className="mkl-parallax__copy">
                    {eyebrow ? (
                        <p className="mkl-parallax__eyebrow">{eyebrow}</p>
                    ) : null}
                    {title ? (
                        <h2 className="mkl-parallax__title"><TextShimmer>{title}</TextShimmer></h2>
                    ) : null}
                    <span className="mkl-parallax__rule" aria-hidden="true"></span>
                    {body ? (
                        <p className="mkl-parallax__body" dangerouslySetInnerHTML={{ __html: body }}></p>
                    ) : null}
                </div>
            </> : null}


            {figure ? (
                <span className="mkl-parallax__index" aria-hidden="true">{figure}</span>
            ) : null}
        </section>
    );
}
